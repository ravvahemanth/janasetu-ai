"""Generates realistic, multi-page sample government notification PDFs for demo."""

from pathlib import Path
import fitz  # PyMuPDF


SAMPLE_V1_PAGES = [
    (
        "GOVERNMENT OF TELANGANA\n"
        "TRIBAL WELFARE DEPARTMENT — NOTIFICATION NO. TW/2026/PS-104\n"
        "Date: 10 January 2026\n\n"
        "SUBJECT: Post-Matric Tribal & Rural Merit Scholarship Scheme (2026-27)\n\n"
        "1. PURPOSE OF THE SCHEME\n"
        "The Tribal Welfare Department invites online applications from eligible Scheduled Tribe (ST) "
        "and economically weaker rural students studying in recognized government or aided colleges "
        "for the Post-Matric Scholarship for the academic year 2026-27. The scheme covers annual "
        "tuition fee reimbursement and a monthly maintenance allowance paid directly through "
        "Aadhaar-seeded Direct Benefit Transfer (DBT).\n\n"
        "2. ELIGIBILITY CRITERIA\n"
        "a) Community: The applicant must belong to a Scheduled Tribe (ST) or eligible rural priority "
        "category notified by the State Government.\n"
        "b) Annual Family Income: Total annual family income from all sources must not exceed "
        "Rs. 2,00,000 (Rupees Two Lakh only) per year.\n"
        "c) Residence / Domicile: The student must be a permanent resident of Telangana State.\n"
        "d) Attendance Requirement: Minimum 75% classroom attendance is mandatory in the previous "
        "semester/academic year to qualify for maintenance allowance.\n"
        "e) Academic Status: The applicant must be enrolled full-time in Intermediate, Diploma, "
        "Undergraduate, or Postgraduate courses.\n"
        "f) Age Limit: Applicant should be between 16 and 30 years of age as on 1 July 2026.\n"
    ),
    (
        "3. FINANCIAL BENEFITS & FEE DETAILS\n"
        "Tuition Fee Reimbursement: Up to Rs. 35,000 per year for Undergraduate and Diploma courses, "
        "and up to Rs. 50,000 per year for Postgraduate courses.\n"
        "Monthly Maintenance Allowance: Rs. 1,200 per month for hostellers and Rs. 750 per month for "
        "day scholars for 10 academic months.\n"
        "Application Processing Fee: Rs. 0 (FREE) on the official ePASS portal. Applicants must NOT "
        "pay any agent or middleman.\n"
        "Late Verification Fee: Applications submitted after the regular window require principal "
        "forwarding with a justified delay note; no financial late fee is charged by the department, "
        "but late submissions after 31 March 2026 will be rejected automatically.\n\n"
        "4. IMPORTANT DEADLINES\n"
        "Online Application Opening Date: 15 January 2026\n"
        "Last Date for Fresh Applications: 15 March 2026\n"
        "Last Date for Renewal Applications: 28 February 2026\n"
        "College Principal Verification Deadline: 25 March 2026\n"
        "Final Window Closure: 31 March 2026\n"
        "Expected First DBT Disbursement: 15 May 2026\n\n"
        "5. REQUIRED CERTIFICATES & DOCUMENTS\n"
        "- Valid Caste / Community Certificate issued by MeeSeva/MRO.\n"
        "- Income Certificate issued on or after 1 April 2025 showing annual family income.\n"
        "- Residence / Domicile Certificate.\n"
        "- Aadhaar Card linked (seeded) to an active student Bank Account (IFSC & passbook copy).\n"
        "- Previous Academic Year Marks Memo and Bonafide/Study Certificate from the college.\n"
        "- Recent passport-size photograph.\n"
    ),
    (
        "6. HOW TO APPLY — STEP-BY-STEP\n"
        "Step 1: Collect all required certificates from your village MeeSeva centre or MRO office.\n"
        "Step 2: Visit your bank branch to confirm Aadhaar Seeding (DBT) is active on your account.\n"
        "Step 3: Register and fill out the application online on the official State ePASS portal.\n"
        "Step 4: Upload clear scans of all certificates (JPG/PDF format, under 1 MB each).\n"
        "Step 5: Submit the printed acknowledgement copy to your College Scholarship Officer for "
        "biometric and attendance verification before 25 March 2026.\n\n"
        "7. IMPORTANT OBLIGATIONS, RESTRICTIONS & PENALTIES\n"
        "a) Single Scholarship Rule: A student cannot receive another government maintenance "
        "scholarship for the same academic year. Dual claims will result in immediate cancellation "
        "and full recovery of disbursed funds.\n"
        "b) Attendance Penalty: If semester attendance falls below 75% without certified medical "
        "grounds, the monthly maintenance allowance for that term will be withheld permanently.\n"
        "c) False Information Penalty: Submitting forged income or community certificates is a "
        "punishable offense under applicable law. The entire scholarship amount must be refunded "
        "with 12% annual interest and the student will be debarred from future schemes for 3 years.\n"
        "d) Bank Account Inactive Risk: If your bank account is not Aadhaar-seeded before "
        "10 April 2026, DBT payment will fail and disbursement may be cancelled for the year.\n"
        "e) Annual Renewal Obligation: Receiving the scholarship this year does not auto-renew it; "
        "students must reapply every academic year.\n\n"
        "For assistance, contact the Tribal Welfare Helpline (Toll-Free): 1800-425-3330.\n"
    ),
]

SAMPLE_V2_PAGES = [
    (
        "GOVERNMENT OF TELANGANA\n"
        "TRIBAL WELFARE DEPARTMENT — REVISED NOTIFICATION NO. TW/2026/PS-104-REV2\n"
        "Date: 05 February 2026\n\n"
        "SUBJECT: Post-Matric Tribal & Rural Merit Scholarship Scheme (2026-27) — REVISED\n\n"
        "1. PURPOSE OF THE SCHEME\n"
        "This revised notification supersedes Notification No. TW/2026/PS-104 dated 10 January 2026. "
        "Online applications are invited from eligible Scheduled Tribe (ST) and rural priority "
        "students studying in recognized colleges for the academic year 2026-27.\n\n"
        "2. ELIGIBILITY CRITERIA\n"
        "a) Community: Scheduled Tribe (ST) or eligible rural priority category.\n"
        "b) Annual Family Income: Increased limit! Total annual family income from all sources must "
        "not exceed Rs. 2,50,000 (Rupees Two Lakh Fifty Thousand only) per year.\n"
        "c) Residence / Domicile: Permanent resident of Telangana State.\n"
        "d) Attendance Requirement: Minimum 70% classroom attendance is mandatory in the previous "
        "academic year (reduced from 75% to support rural commuting students).\n"
        "e) Age Limit: Applicant should be between 16 and 32 years of age as on 1 July 2026.\n"
    ),
    (
        "3. REVISED FINANCIAL BENEFITS & DEADLINES\n"
        "Tuition Fee Reimbursement: Up to Rs. 40,000 per year for Undergraduate/Diploma courses, "
        "and up to Rs. 55,000 per year for Postgraduate courses.\n"
        "Monthly Maintenance Allowance: Rs. 1,500 per month for hostellers and Rs. 900 per month for "
        "day scholars for 10 academic months.\n"
        "Application Processing Fee: Rs. 0 (FREE).\n\n"
        "4. EXTENDED DEADLINES\n"
        "Last Date for Fresh Applications: 10 April 2026 (extended from 15 March 2026).\n"
        "Last Date for Renewal Applications: 20 March 2026 (extended from 28 February 2026).\n"
        "College Principal Verification Deadline: 20 April 2026.\n"
        "Expected First DBT Disbursement: 05 June 2026.\n\n"
        "5. OBLIGATIONS & PENALTIES\n"
        "a) Single Scholarship Rule remains strictly enforced; dual claims trigger full recovery.\n"
        "b) False Information Penalty: Forged certificates require refund with 12% annual interest "
        "and 3-year debarment.\n"
        "c) Aadhaar Seeding (DBT) must be completed before 30 April 2026.\n"
    ),
]


def _build_pdf_bytes(title: str, pages: list[str]) -> bytes:
    doc = fitz.open()
    for i, body in enumerate(pages, start=1):
        page = doc.new_page(width=595, height=842)  # A4
        header = f"Janasetu AI Demo Document — {title}  |  Page {i} of {len(pages)}"
        page.insert_text((45, 38), header, fontsize=8.5, color=(0.35, 0.42, 0.5))
        page.draw_line((45, 46), (550, 46), color=(0.05, 0.58, 0.53), width=1.2)
        rect = fitz.Rect(45, 62, 550, 795)
        page.insert_textbox(rect, body, fontsize=10.5, fontname="helv", lineheight=1.38, color=(0.06, 0.09, 0.16))
        page.insert_text((45, 818), "Official demo notification created for Edvinci AI Hackathon 2026 (PS-03).", fontsize=8, color=(0.45, 0.5, 0.58))
    data = doc.tobytes()
    doc.close()
    return data


def get_sample_pdf_bytes(variant: str = "v1") -> tuple[str, bytes]:
    if variant == "v2":
        return "Tribal_Scholarship_Notification_2026_Revised.pdf", _build_pdf_bytes(
            "Revised Scholarship Notice (v2)", SAMPLE_V2_PAGES
        )
    return "Tribal_Scholarship_Notification_2026.pdf", _build_pdf_bytes(
        "Tribal Scholarship Notice 2026", SAMPLE_V1_PAGES
    )


def save_sample_pdfs_to_disk(output_dir: Path) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)
    for variant in ("v1", "v2"):
        name, data = get_sample_pdf_bytes(variant)
        (output_dir / name).write_bytes(data)
