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


SAMPLE_RENTAL_PAGES = [
    (
        "RESIDENTIAL LEAVE AND LICENSE (RENTAL) AGREEMENT\n"
        "Agreement Reference No: HYD/RENT/2026/0841 | Executed at Hyderabad, Telangana, India\n\n"
        "Execution Date: 15 December 2026\n"
        "Commencement Date: 01 January 2027\n"
        "Lease Duration: 11 Months (Ending 30 November 2027)\n"
        "Monthly Rent: INR 22,500/- (Excluding Maintenance)\n"
        "Security Deposit: INR 90,000/- (4 Months Rent)\n"
        "Rent Due Date: On or before the 5th of every month\n\n"
        "This Residential Leave and License Agreement (\"Agreement\") is made and entered into on this "
        "15th day of December, 2026, by and between:\n\n"
        "1. LANDLORD (LICENSOR): Mr. Suresh Venkata Rao, S/o Late Mr. Narayana Rao, aged 54 years, "
        "residing at Plot No. 42, Jubilee Hills, Road No. 10, Hyderabad - 500033 (hereinafter referred "
        "to as the \"Landlord\", which expression shall unless repugnant to the context include his "
        "legal heirs, successors, and assigns).\n\n"
        "2. TENANT (LICENSEE): Ms. Ananya Sharma, D/o Mr. Rajesh Sharma, aged 26 years, permanently "
        "residing at Flat 204, Green Valley Apartments, MVP Colony, Visakhapatnam - 530017, currently "
        "employed at Cyberabad Tech Park, Hyderabad (hereinafter referred to as the \"Tenant\", which "
        "expression shall include her permitted occupants).\n\n"
        "3. SCHEDULE OF PREMISES: Residential Flat No. 302, Third Floor, \"Sri Sai Residency\", Plot "
        "No. 18, Kondapur Main Road, Hyderabad - 500084, comprising 2 Bedrooms, 1 Hall, 1 Kitchen, "
        "2 Bathrooms, 1 Balcony, and 1 Covered Two-Wheeler Parking Slot, together with standard "
        "electrical fittings, two ceiling fans, one geyser, and modular kitchen cabinets (\"Premises\").\n\n"
        "SCHEDULE OF FINANCIAL OBLIGATIONS & KEY DATES\n"
        "- Monthly Base Rent: INR 22,500 per month - Payable via UPI/NEFT on or before the 5th of each calendar month.\n"
        "- Late Payment Penalty: INR 500 per day - Charged automatically from the 6th day of the month until paid in full.\n"
        "- Interest-Free Security Deposit: INR 90,000 (One-time) - Paid via Bank Transfer (Ref: UTR99281746) prior to key handover.\n"
        "- Society Maintenance & Water: INR 2,500 per month - Payable directly to Sri Sai Residents Welfare Association by the 10th.\n"
        "- Mandatory Painting & Cleaning Fee: INR 12,000 (Fixed deduction) - Deducted automatically from Security Deposit upon vacating, regardless of stay length.\n"
        "- Annual Renewal Escalation: 10% increase on Base Rent - Applies automatically if extended beyond 30 November 2027 (to INR 24,750/month).\n\n"
        "TERMS, OBLIGATIONS, AND BINDING COVENANTS\n"
        "1. Tenure and Lock-In Period: This Agreement shall remain in force for a fixed period of eleven "
        "(11) months commencing on 01 January 2027 and expiring on 30 November 2027. The first six (6) "
        "months (01 January 2027 to 30 June 2027) shall constitute a strict Lock-In Period. If the Tenant "
        "vacates or terminates this Agreement during the Lock-In Period for any reason whatsoever, the "
        "Landlord shall forfeit 100% of the INR 90,000 Security Deposit as liquidated damages.\n"
    ),
    (
        "2. Payment of Rent and Default Consequences: The Tenant shall pay the monthly rent of INR 22,500 "
        "in advance on or before the 5th day of every English calendar month. Delay beyond the 5th day "
        "attracts a late fee of INR 500 per day. If rent remains unpaid for more than fifteen (15) "
        "consecutive days (i.e., past the 20th of the month), the Landlord reserves the unilateral right "
        "to disconnect electricity and water supply to the Premises and initiate immediate eviction without "
        "further notice.\n\n"
        "3. Utility Bills and Statutory Charges: Electricity charges as per the separate sub-meter "
        "(Meter No. TS-HYD-88412, initial reading: 4,120 units) and piped gas charges shall be paid "
        "directly by the Tenant before their respective due dates. Property tax and structural building "
        "insurance shall be borne by the Landlord.\n\n"
        "4. Notice Period and Termination After Lock-In: After completion of the 6-month Lock-In Period, "
        "either party may terminate this Agreement by serving sixty (60) days' prior written notice via "
        "registered email or speed post. If the Tenant vacates without serving the full 60-day notice, "
        "two months' rent (INR 45,000) shall be deducted from the Security Deposit in lieu of notice.\n\n"
        "5. Right of Inspection and Unannounced Entry (Risk Clause): Notwithstanding anything contained "
        "elsewhere in this Agreement, the Landlord or his authorized representatives shall have the "
        "unrestricted right to enter and inspect the Premises at any hour of the day or night without "
        "prior intimation or consent from the Tenant. The Tenant shall not change the main door lock or "
        "install any additional security latch without handing over a duplicate key to the Landlord "
        "within 24 hours.\n\n"
        "6. Repairs, Maintenance, and Structural Alterations: Day-to-day minor repairs (such as fuse "
        "replacement, tap washers, and bulb replacements costing under INR 1,000) shall be borne by the "
        "Tenant. Major structural or plumbing repairs shall be handled by the Landlord. The Tenant shall "
        "not drill holes in walls, paint surfaces, or make structural modifications without prior written "
        "permission.\n\n"
        "7. Restrictions on Usage, Guests, and Subletting: The Premises shall be used strictly for "
        "residential purposes by the Tenant alone. Subletting, assigning, or sharing the flat with paying "
        "guests is strictly prohibited. Overnight guests are permitted for a maximum of three (3) "
        "consecutive nights per month; hosting any guest beyond three nights requires prior written "
        "approval from the Landlord and attracts an additional occupancy surcharge of INR 1,000 per day.\n\n"
        "8. Unilateral Liability Waiver and Indemnity: The Landlord shall not be responsible or liable "
        "for any loss, theft, fire, water damage, electrical short-circuit, or personal injury sustained "
        "by the Tenant or her belongings inside the Premises or parking area, even if such damage arises "
        "from defective wiring or structural negligence on the part of the Landlord.\n\n"
        "9. Handover and Refund of Security Deposit: Upon expiration or valid termination of this "
        "Agreement, the Tenant shall hand over vacant and peaceful possession of the Premises in good "
        "condition. The Landlord shall refund the Security Deposit of INR 90,000 within forty-five (45) "
        "days after physical handover, after deducting the mandatory INR 12,000 painting/cleaning charge, "
        "unpaid utility bills, and any cost of repairing damages beyond normal wear and tear. Any delay "
        "in vacating beyond 30 November 2027 shall incur a holdover penalty of INR 2,000 per day.\n\n"
        "10. Governing Law and Dispute Resolution: This Agreement shall be governed by the laws of India, "
        "and the courts in Hyderabad, Telangana shall have exclusive jurisdiction over any disputes arising "
        "hereunder.\n\n"
        "SIGNATURES & WITNESSES (Executed on 15 December 2026):\n"
        "Landlord: Mr. Suresh Venkata Rao | PAN: ABCPR1234K | Phone: +91-98490-11223\n"
        "Tenant: Ms. Ananya Sharma | PAN: XYZPS5678M | Phone: +91-91234-55667\n"
        "Witness 1: Mr. Karthik Reddy - Flat 101, Sri Sai Residency, Kondapur, Hyderabad\n"
        "Witness 2: Ms. Priya Nair - Plot 14, Madhapur, Hyderabad\n"
        "Sample Synthetic Document Created for Educational & Software Testing Purposes Only."
    ),
]

SAMPLE_TRILINGUAL_PAGES = [
    (
        "PUBLIC WELFARE & BENEFIT DISBURSEMENT NOTICE (2026-27)\n"
        "Trilingual Official Circular — English (eng) | తెలుగు (tel) | हिन्दी (hin)\n"
        "Ref No: GOV/WEL-2026/TRILINGUAL-09 | Date: 13-12-2026 | OCR Languages: eng+tel+hin\n\n"
        "1. ENGLISH SECTION (eng) — Official Notification\n"
        "All eligible beneficiaries registered under the State Social Security & Scholarship Scheme are "
        "hereby notified that annual e-KYC verification and bank account seeding must be completed before "
        "15 January 2027.\n"
        "- Income Ceiling: Annual household income must not exceed Rs. 2,50,000/-.\n"
        "- Mandatory Verification: Aadhaar biometric authentication and active NPCI-mapped IFSC bank details are compulsory.\n"
        "- Penalty Clause: Incomplete applications or mismatched account numbers will lead to automatic suspension of benefit transfer.\n\n"
        "2. తెలుగు విభాగం (tel) — అధికారిక ప్రకటన\n"
        "రాష్ట్ర సామాజిక భద్రత మరియు స్కాలర్‌షిప్ పథకం కింద నమోదైన అర్హులైన లబ్ధిదారులందరికీ తెలియజేయునది ఏమనగా, "
        "వార్షిక e-KYC ధృవీకరణ మరియు బ్యాంక్ ఖాతా అనుసంధాన ప్రక్రియను 15 జనవరి 2027 లోపు పూర్తి చేయవలెను.\n"
        "- ఆదాయ పరిమితి: కుటుంబ వార్షిక ఆదాయం రూ. 2,50,000/- మించకూడదు.\n"
        "- తప్పనిసరి ధృవీకరణ: ఆధార్ బయోమెట్రిక్ ధృవీకరణ మరియు NPCI-మ్యాప్ చేయబడిన క్రియాశీల బ్యాంక్ IFSC వివరాలు తప్పనిసరి.\n"
        "- నిబంధన హెచ్చరిక: అసంపూర్తి దరఖాస్తులు లేదా తప్పుడు ఖాతా నంబర్లు ఉన్నట్లయితే నగదు బదిలీ నిలిపివేయబడును.\n\n"
        "3. हिन्दी अनुभाग (hin) — आधिकारिक सूचना\n"
        "राज्य सामाजिक सुरक्षा एवं छात्रवृत्ति योजना के अंतर्गत पंजीकृत सभी पात्र लाभार्थियों को सूचित किया जाता है "
        "कि वार्षिक e-KYC सत्यापन और बैंक खाता लिंकिंग की प्रक्रिया 15 जनवरी 2027 से पहले अनिवार्य रूप से पूर्ण कर लें।\n"
        "- आय सीमा: परिवार की वार्षिक आय ₹2,50,000/- से अधिक नहीं होनी चाहिए।\n"
        "- अनिवार्य सत्यापन: आधार बायोमेट्रिक प्रमाणीकरण और सक्रिय NPCI-मैप किया गया बैंक IFSC विवरण आवश्यक है।\n"
        "- चेतावनी नियम: अपूर्ण आवेदन या गलत खाता संख्या पाए जाने पर लाभ राशि का हस्तांतरण स्वतः रोक दिया जाएगा।\n\n"
        "4. Trilingual Key-Value Comparison Matrix (eng + tel + hin)\n"
        "- Application Deadline: 15-01-2027 | దరఖాస్తు చివరి తేదీ: 15-01-2027 | आवेदन की अंतिम तिथि: 15-01-2027\n"
        "- Maximum Annual Income: ₹2,50,000 | గరిష్ట వార్షిక ఆదాయం: రూ. 2,50,000 | अधिकतम वार्षिक आय: ₹2,50,000\n"
        "- Helpline: 1800-425-2026 (Toll-Free) | హెల్ప్‌లైన్: 1800-425-2026 (ఉచిత కాల్) | हेल्पलाइन: 1800-425-2026 (टोल-फ्री)\n"
    ),
    (
        "Janasetu AI Multi-Language OCR Benchmark • Scripts: Latin (eng), Telugu (tel), Devanagari (hin)\n"
        "Ref No: GOV/WEL-2026/TRILINGUAL-09 | Official Circular Summary\n\n"
        "Key Action Summary:\n"
        "- Deadline for annual e-KYC verification and bank account seeding: 15 January 2027 (15-01-2027).\n"
        "- Annual household income ceiling: Rs. 2,50,000/-.\n"
        "- Mandatory requirements: Aadhaar biometric authentication and active NPCI-mapped IFSC bank account.\n"
        "- Penalty: Incomplete applications or mismatched account numbers cause automatic suspension of benefit transfer.\n"
        "- Toll-Free Helpline: 1800-425-2026.\n"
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


def _build_trilingual_pdf_bytes() -> bytes:
    doc = fitz.open()
    page1_html = """
    <div style="font-family: sans-serif; color: #0B1C30; font-size: 9.5pt; line-height: 1.4;">
      <div style="background:#061542; color:#FFFFFF; padding:12px 14px; border-radius:4px; margin-bottom:10px;">
        <div style="font-size:13pt; font-weight:bold;">PUBLIC WELFARE &amp; BENEFIT DISBURSEMENT NOTICE (2026-27)</div>
        <div style="font-size:8.5pt; color:#D5E3FF;">Trilingual Official Circular — English (eng) • తెలుగు (tel) • हिन्दी (hin)</div>
      </div>
      <div style="font-size:8.5pt; padding:6px 8px; background:#EFF4FF; border:1px solid #C6C5D0; margin-bottom:10px;">
        <b>Ref No:</b> GOV/WEL-2026/TRILINGUAL-09 &nbsp;&nbsp;|&nbsp;&nbsp; <b>Date:</b> 13-12-2026 &nbsp;&nbsp;|&nbsp;&nbsp; <b>OCR Languages:</b> eng+tel+hin
      </div>
      <div style="background:#1D4ED8; color:#FFFFFF; padding:4px 8px; font-weight:bold; font-size:9.5pt;">1. ENGLISH SECTION (eng) — Official Notification</div>
      <div style="border:1px solid #CBD5E1; padding:8px; margin-bottom:10px;">
        All eligible beneficiaries registered under the <b>State Social Security &amp; Scholarship Scheme</b> are hereby notified that annual e-KYC verification and bank account seeding must be completed before <b>15 January 2027</b>.
        <ul>
          <li><b>Income Ceiling:</b> Annual household income must not exceed Rs. 2,50,000/-.</li>
          <li><b>Mandatory Verification:</b> Aadhaar biometric authentication and active NPCI-mapped IFSC bank details are compulsory.</li>
          <li><b>Penalty Clause:</b> Incomplete applications or mismatched account numbers will lead to automatic suspension of benefit transfer.</li>
        </ul>
      </div>
      <div style="background:#006A63; color:#FFFFFF; padding:4px 8px; font-weight:bold; font-size:9.5pt;">2. తెలుగు విభాగం (tel) — అధికారిక ప్రకటన</div>
      <div style="border:1px solid #CBD5E1; padding:8px; margin-bottom:10px;">
        రాష్ట్ర సామాజిక భద్రత మరియు స్కాలర్‌షిప్ పథకం కింద నమోదైన అర్హులైన లబ్ధిదారులందరికీ తెలియజేయునది ఏమనగా, వార్షిక e-KYC ధృవీకరణ మరియు బ్యాంక్ ఖాతా అనుసంధాన ప్రక్రియను <b>15 జనవరి 2027</b> లోపు పూర్తి చేయవలెను.
        <ul>
          <li><b>ఆదాయ పరిమితి:</b> కుటుంబ వార్షిక ఆదాయం రూ. 2,50,000/- మించకూడదు.</li>
          <li><b>తప్పనిసరి ధృవీకరణ:</b> ఆధార్ బయోమెట్రిక్ ధృవీకరణ మరియు NPCI-మ్యాప్ చేయబడిన క్రియాశీల బ్యాంక్ IFSC వివరాలు తప్పనిసరి.</li>
          <li><b>నిబంధన హెచ్చరిక:</b> అసంపూర్తి దరఖాస్తులు లేదా తప్పుడు ఖాతా నంబర్లు ఉన్నట్లయితే నగదు బదిలీ నిలిపివేయబడును.</li>
        </ul>
      </div>
      <div style="background:#C26A00; color:#FFFFFF; padding:4px 8px; font-weight:bold; font-size:9.5pt;">3. हिन्दी अनुभाग (hin) — आधिकारिक सूचना</div>
      <div style="border:1px solid #CBD5E1; padding:8px; margin-bottom:10px;">
        राज्य सामाजिक सुरक्षा एवं छात्रवृत्ति योजना के अंतर्गत पंजीकृत सभी पात्र लाभार्थियों को सूचित किया जाता है कि वार्षिक e-KYC सत्यापन और बैंक खाता लिंकिंग की प्रक्रिया <b>15 जनवरी 2027</b> से पहले अनिवार्य रूप से पूर्ण कर लें।
        <ul>
          <li><b>आय सीमा:</b> परिवार की वार्षिक आय ₹2,50,000/- से अधिक नहीं होनी चाहिए।</li>
          <li><b>अनिवार्य सत्यापन:</b> आधार बायोमेट्रिक प्रमाणीकरण और सक्रिय NPCI-मैप किया गया बैंक IFSC विवरण आवश्यक है।</li>
          <li><b>चेतावनी नियम:</b> अपूर्ण आवेदन या गलत खाता संख्या पाए जाने पर लाभ राशि का हस्तांतरण स्वतः रोक दिया जाएगा।</li>
        </ul>
      </div>
      <div style="font-weight:bold; border-left:3px solid #C26A00; padding-left:6px; margin-bottom:4px;">4. Trilingual Key-Value Comparison Matrix (eng + tel + hin)</div>
      <table style="width:100%; border-collapse:collapse; font-size:8.5pt;">
        <tr style="background:#061542; color:#FFFFFF;">
          <th style="padding:5px; border:1px solid #CBD5E1; text-align:left;">English (eng)</th>
          <th style="padding:5px; border:1px solid #CBD5E1; text-align:left;">తెలుగు (tel)</th>
          <th style="padding:5px; border:1px solid #CBD5E1; text-align:left;">हिन्दी (hin)</th>
        </tr>
        <tr>
          <td style="padding:5px; border:1px solid #CBD5E1;">Application Deadline: 15-01-2027</td>
          <td style="padding:5px; border:1px solid #CBD5E1;">దరఖాస్తు చివరి తేదీ: 15-01-2027</td>
          <td style="padding:5px; border:1px solid #CBD5E1;">आवेदन की अंतिम तिथि: 15-01-2027</td>
        </tr>
        <tr style="background:#F8FAFC;">
          <td style="padding:5px; border:1px solid #CBD5E1;">Maximum Annual Income: ₹2,50,000</td>
          <td style="padding:5px; border:1px solid #CBD5E1;">గరిష్ట వార్షిక ఆదాయం: రూ. 2,50,000</td>
          <td style="padding:5px; border:1px solid #CBD5E1;">अधिकतम वार्षिक आय: ₹2,50,000</td>
        </tr>
        <tr>
          <td style="padding:5px; border:1px solid #CBD5E1;">Helpline: 1800-425-2026 (Toll-Free)</td>
          <td style="padding:5px; border:1px solid #CBD5E1;">హెల్ప్‌లైన్: 1800-425-2026 (ఉచిత కాల్)</td>
          <td style="padding:5px; border:1px solid #CBD5E1;">हेल्पलाइन: 1800-425-2026 (टोल-फ्री)</td>
        </tr>
      </table>
    </div>
    """
    p1 = doc.new_page(width=595, height=842)
    p1.insert_htmlbox(fitz.Rect(36, 32, 559, 806), page1_html)

    p2 = doc.new_page(width=595, height=842)
    p2.draw_line((36, 46), (559, 46), color=(0.78, 0.8, 0.84), width=0.8)
    p2.insert_textbox(
        fitz.Rect(36, 58, 559, 780),
        SAMPLE_TRILINGUAL_PAGES[1],
        fontsize=10,
        fontname="helv",
        lineheight=1.45,
        color=(0.25, 0.3, 0.38),
    )

    data = doc.tobytes()
    doc.close()
    return data


def get_sample_pages_override(variant: str) -> list[str] | None:
    """Return clean UTF-8 page texts when PDF CMap extraction can garble Indic ligatures."""
    if variant == "trilingual":
        return list(SAMPLE_TRILINGUAL_PAGES)
    return None


def get_sample_pdf_bytes(variant: str = "v1") -> tuple[str, bytes]:
    if variant == "v2":
        return "Tribal_Scholarship_Notification_2026_Revised.pdf", _build_pdf_bytes(
            "Revised Scholarship Notice (v2)", SAMPLE_V2_PAGES
        )
    if variant == "rental":
        return "Residential_Rental_Agreement_2026.pdf", _build_pdf_bytes(
            "Residential Leave & License Agreement", SAMPLE_RENTAL_PAGES
        )
    if variant == "trilingual":
        return "Public_Welfare_Trilingual_Notice_2026.pdf", _build_trilingual_pdf_bytes()
    return "Tribal_Scholarship_Notification_2026.pdf", _build_pdf_bytes(
        "Tribal Scholarship Notice 2026", SAMPLE_V1_PAGES
    )


def save_sample_pdfs_to_disk(output_dir: Path) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)
    for variant in ("v1", "v2", "rental", "trilingual"):
        name, data = get_sample_pdf_bytes(variant)
        (output_dir / name).write_bytes(data)
