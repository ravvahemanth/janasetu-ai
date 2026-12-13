"""
Tesseract OCR Service for Janasetu AI.
- Validates the actual executable exists and can run (`tesseract --version`).
- Detects installed language packs via `tesseract --list-langs`.
- Checks eng, tel, and hin individually and reports missing packs honestly.
- Applies gentle document-safe image preprocessing (EXIF transpose, grayscale,
  upscaling low-res scans, autocontrast, light sharpen, thresholding fallback).
- Releases temporary image memory after every page.
- Never logs document contents.
"""

import io
import shutil
import subprocess
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from PIL import Image, ImageFilter, ImageOps

from app.core.config import get_settings

try:
    import pytesseract
except ImportError:  # pragma: no cover
    pytesseract = None

DEFAULT_COMMON_WINDOWS_PATHS = (
    r"C:\Program Files\Tesseract-OCR\tesseract.exe",
    r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
)

OCR_TIMEOUT_SECONDS = 30
TARGET_LANG_CODES = ("eng", "tel", "hin", "guj")

HINT_TO_OCR_LANGS: Dict[str, str] = {
    "en": "eng",
    "eng": "eng",
    "gu": "eng+guj",
    "guj": "eng+guj",
    "gu-en": "guj+eng",
    "hi": "eng+hin",
    "hin": "eng+hin",
    "te": "eng+tel",
    "tel": "eng+tel",
    "gu+hi": "guj+hin",
    # Bhili has no official Tesseract traineddata; use Devanagari/Gujarati bridge packs
    "bhb": "hin+guj+eng",
    "bhb-guj": "guj+eng",
    "bhb-dev": "hin+eng",
}


class OCRService:
    """Production-ready Tesseract OCR wrapper with real binary & lang-pack validation."""

    def __init__(self) -> None:
        self._cmd: str = ""
        self._version: Optional[str] = None
        self._installed_langs: List[str] = []
        self._available: bool = False
        self._error: Optional[str] = None
        self.refresh()

    def refresh(self) -> None:
        """Re-detect executable, version, and installed traineddata language packs."""
        settings = get_settings()
        self._cmd = ""
        self._version = None
        self._installed_langs = []
        self._available = False
        self._error = None

        if not settings.ocr_enabled:
            self._error = "OCR is disabled via OCR_ENABLED=false in backend/.env."
            return

        if pytesseract is None:
            self._error = "Python package pytesseract is not installed."
            return

        # Resolve configured path -> PATH -> common Windows install paths
        candidates: List[str] = []
        if settings.tesseract_cmd and settings.tesseract_cmd.strip():
            candidates.append(settings.tesseract_cmd.strip().strip('"'))
        which_path = shutil.which("tesseract")
        if which_path:
            candidates.append(which_path)
        for win_path in DEFAULT_COMMON_WINDOWS_PATHS:
            if win_path not in candidates:
                candidates.append(win_path)

        found_cmd = ""
        for cand in candidates:
            if Path(cand).is_file():
                found_cmd = cand
                break

        if not found_cmd:
            self._error = (
                "Tesseract OCR executable was not found. "
                "Install Tesseract OCR and set TESSERACT_CMD in backend/.env."
            )
            return

        self._cmd = found_cmd
        pytesseract.pytesseract.tesseract_cmd = found_cmd

        # Verify executable actually runs and capture version
        try:
            ver_proc = subprocess.run(
                [found_cmd, "--version"],
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
            )
            if ver_proc.returncode != 0:
                self._error = f"Tesseract executable failed to run (exit {ver_proc.returncode})."
                return
            first_line = (ver_proc.stdout or ver_proc.stderr or "").splitlines()
            self._version = first_line[0].strip() if first_line else "unknown"
        except Exception as exc:
            self._error = f"Could not execute Tesseract binary: {exc}"
            return

        # Query installed language packs
        try:
            langs_proc = subprocess.run(
                [found_cmd, "--list-langs"],
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
            )
            parsed: List[str] = []
            for line in (langs_proc.stdout or "").splitlines():
                stripped = line.strip()
                if not stripped or stripped.lower().startswith("list of available"):
                    continue
                parsed.append(stripped)
            self._installed_langs = sorted(set(parsed))
        except Exception:
            self._installed_langs = []

        self._available = True

    def is_available(self) -> bool:
        return self._available

    @property
    def executable_path(self) -> str:
        return self._cmd

    @property
    def version(self) -> Optional[str]:
        return self._version

    @property
    def supported_languages(self) -> List[str]:
        return list(self._installed_langs)

    def get_configured_language_string(self) -> str:
        return (get_settings().tesseract_lang or "eng+tel+hin").strip()

    def resolve_ocr_languages(self, requested: Optional[str] = None) -> Tuple[str, List[str]]:
        """
        Intersect requested languages (e.g. 'eng+tel+hin') with actually installed packs.
        Returns (usable_lang_string, missing_lang_list).
        Never silently pretends missing Telugu/Hindi packs ran.
        """
        req_str = (requested or self.get_configured_language_string()).strip()
        req_list = [p.strip() for p in req_str.split("+") if p.strip()]
        installed_set = set(self._installed_langs)

        usable = [code for code in req_list if code in installed_set]
        missing = [code for code in req_list if code not in installed_set]

        if not usable:
            if "eng" in installed_set:
                usable = ["eng"]
            elif self._installed_langs:
                usable = [self._installed_langs[0]]

        return "+".join(usable), missing

    def select_ocr_languages(self, hint_language: Optional[str] = None) -> Tuple[str, List[str]]:
        """Choose targeted OCR language pack(s) based on a document language hint."""
        key = (hint_language or "").strip().lower()
        requested = HINT_TO_OCR_LANGS.get(key)
        return self.resolve_ocr_languages(requested or None)

    def get_status_dict(self) -> Dict:
        cfg_lang = self.get_configured_language_string()
        usable, missing = self.resolve_ocr_languages(cfg_lang) if self._available else ("", [])
        installed_set = set(self._installed_langs)
        pack_status = {code: (code in installed_set) for code in TARGET_LANG_CODES}

        missing_hints = []
        if self._available and missing:
            missing_hints.append(
                f"Missing Tesseract traineddata pack(s): {', '.join(missing)}. "
                "Download the missing .traineddata files from github.com/tesseract-ocr/tessdata "
                "into your Tesseract tessdata folder (e.g. C:\\Program Files\\Tesseract-OCR\\tessdata\\)."
            )

        return {
            "ocr_available": self._available,
            "executable_path": self._cmd or None,
            "tesseract_version": self._version,
            "supported_languages": self._installed_langs,
            "configured_languages": cfg_lang,
            "active_languages": usable or None,
            "missing_languages": missing,
            "language_packs": pack_status,
            "status_message": self.get_status_message(),
            "hints": missing_hints,
        }

    def get_status_message(self) -> str:
        if not self._available:
            return self._error or (
                "Tesseract OCR binary is not available on the server. "
                "Install Tesseract OCR and set TESSERACT_CMD in backend/.env to enable OCR."
            )
        usable, missing = self.resolve_ocr_languages()
        base = f"Tesseract OCR ready ({self._version}) at {self._cmd}. Active packs: {usable or 'none'}."
        if missing:
            base += f" Missing pack(s): {', '.join(missing)}."
        return base

    @staticmethod
    def _preprocess_image(image: Image.Image) -> Image.Image:
        """Gentle document preprocessing that improves OCR without destroying thin Indic glyphs."""
        img = ImageOps.exif_transpose(image)
        if img.mode != "L":
            img = img.convert("L")

        # Upscale low-resolution scans/photos so small print stays crisp
        width, height = img.size
        if width < 900 and width > 0:
            scale = min(2.5, 1200.0 / width)
            new_size = (int(width * scale), int(height * scale))
            img = img.resize(new_size, Image.Resampling.LANCZOS)

        # Gentle contrast boost & slight sharpening
        img = ImageOps.autocontrast(img, cutoff=1)
        img = img.filter(ImageFilter.SHARPEN)
        return img

    @staticmethod
    def _threshold_image(gray: Image.Image) -> Image.Image:
        """Simple luminance thresholding fallback for faded or shadowed scans."""
        return gray.point(lambda p: 255 if p > 165 else 0, mode="1").convert("L")

    def _run_tesseract(self, img: Image.Image, lang: str, psm: int = 3) -> Tuple[str, Optional[float]]:
        cfg = f"--oem 3 --psm {psm}"
        data = pytesseract.image_to_data(
            img,
            lang=lang,
            config=cfg,
            timeout=OCR_TIMEOUT_SECONDS,
            output_type=pytesseract.Output.DICT,
        )
        confs: List[float] = []
        for conf in data.get("conf", []):
            try:
                c = float(conf)
                if c >= 0:
                    confs.append(c)
            except (ValueError, TypeError):
                pass
        raw_text = pytesseract.image_to_string(
            img,
            lang=lang,
            config=cfg,
            timeout=OCR_TIMEOUT_SECONDS,
        ).strip()
        avg_conf = round(sum(confs) / len(confs), 1) if confs else None
        return raw_text, avg_conf

    def extract_text_from_image_bytes(
        self, image_bytes: bytes, lang: Optional[str] = None
    ) -> Tuple[str, Optional[float], Optional[str], Optional[str]]:
        """
        Run OCR on image bytes.
        Returns (text, avg_confidence_0_to_100, warning_message, used_languages).
        """
        if not self._available:
            return "", None, self.get_status_message(), None

        usable_lang, missing_langs = self.resolve_ocr_languages(lang)
        if not usable_lang:
            return "", None, "No usable Tesseract language packs are installed.", None

        warnings: List[str] = []
        if missing_langs:
            warnings.append(
                f"OCR language pack(s) not installed: {', '.join(missing_langs)}. "
                f"Ran using '{usable_lang}' only — non-English text may need manual review."
            )

        orig_img: Optional[Image.Image] = None
        proc_img: Optional[Image.Image] = None
        thresh_img: Optional[Image.Image] = None
        try:
            orig_img = Image.open(io.BytesIO(image_bytes))
            proc_img = self._preprocess_image(orig_img)

            text, avg_conf = self._run_tesseract(proc_img, lang=usable_lang, psm=3)

            # Retry with high-contrast threshold pass only if result is weak/empty
            if not text or (avg_conf is not None and avg_conf < 55):
                thresh_img = self._threshold_image(proc_img)
                t2, c2 = self._run_tesseract(thresh_img, lang=usable_lang, psm=6)
                if t2 and (
                    not text
                    or (c2 is not None and (avg_conf is None or c2 > avg_conf + 4))
                ):
                    text, avg_conf = t2, c2

            if not text:
                warnings.append("OCR ran successfully but did not detect readable text on this page.")
            elif avg_conf is not None and avg_conf < 55:
                warnings.append(
                    f"Low OCR confidence ({avg_conf}%). Please verify text against the original scan."
                )

            warning_msg = " ".join(warnings) if warnings else None
            return text, avg_conf, warning_msg, usable_lang
        except RuntimeError as exc:
            return "", None, f"OCR timed out or failed: {exc}", usable_lang
        except Exception as exc:
            return "", None, f"OCR processing error: {exc}", usable_lang
        finally:
            for obj in (thresh_img, proc_img, orig_img):
                if obj is not None:
                    try:
                        obj.close()
                    except Exception:
                        pass


ocr_service = OCRService()
