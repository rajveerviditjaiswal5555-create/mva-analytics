"""Deterministic synthetic student-record generator for DEMO mode.

IMPORTANT: Every record produced here is fictional. Names are assembled from
common name pools and are not associated with any real person. No student
personally identifiable information is used.

The generator produces *statistically realistic* fictional records: names match
gender and region, entrance scores correlate with previous academic percentage
and admission outcomes, birth dates match the class applied for, registration
dates fall in a Nov-Feb application window, cities are weighted by size, and
application/student IDs are issued chronologically by registration date.
It remains clearly-labelled DEMO data — no record represents a real student.
"""
from __future__ import annotations

import random
from datetime import date, timedelta
from typing import Any

# (state, weight, [(city, district, pincode), ...]) — larger cities listed first
# (city selection below is position-weighted, so order matters).
INDIA_STATES: list[tuple[str, float, list[tuple[str, str, str]]]] = [
    ("Madhya Pradesh", 0.395, [
        ("Burhanpur", "Burhanpur", "450331"), ("Indore", "Indore", "452001"),
        ("Bhopal", "Bhopal", "462001"), ("Jabalpur", "Jabalpur", "482001"),
        ("Ujjain", "Ujjain", "456001"), ("Gwalior", "Gwalior", "474001"),
        ("Khandwa", "Khandwa", "450001"), ("Dhar", "Dhar", "454001"),
        ("Dewas", "Dewas", "455001"), ("Ratlam", "Ratlam", "457001"),
        ("Sagar", "Sagar", "470001"), ("Sehore", "Sehore", "466001"),
        ("Shahpur", "Burhanpur", "450114"), ("Nepanagar", "Burhanpur", "450221"),
        ("Rajendra Nagar", "Indore", "452012"), ("Mandideep", "Bhopal", "462026"),
        ("Sihora", "Jabalpur", "483001"), ("Nagda", "Ujjain", "456331"),
        ("Morar", "Gwalior", "474006"), ("Manawar", "Dhar", "454446"),
        ("Ashta", "Sehore", "466116"), ("Jaora", "Ratlam", "457226"),
    ]),
    ("Maharashtra", 0.140, [
        ("Mumbai", "Mumbai City", "400001"), ("Pune", "Pune", "411001"),
        ("Nagpur", "Nagpur", "440001"), ("Nashik", "Nashik", "422001"),
        ("Aurangabad", "Aurangabad", "431001"), ("Amravati", "Amravati", "444001"),
        ("Kolhapur", "Kolhapur", "416001"), ("Solapur", "Solapur", "413001"),
    ]),
    ("Rajasthan", 0.090, [
        ("Jaipur", "Jaipur", "302001"), ("Jodhpur", "Jodhpur", "342001"),
        ("Udaipur", "Udaipur", "313001"), ("Kota", "Kota", "324001"),
        ("Bikaner", "Bikaner", "334001"), ("Ajmer", "Ajmer", "305001"),
    ]),
    ("Gujarat", 0.075, [
        ("Ahmedabad", "Ahmedabad", "380001"), ("Surat", "Surat", "395001"),
        ("Vadodara", "Vadodara", "390001"), ("Rajkot", "Rajkot", "360001"),
        ("Bhavnagar", "Bhavnagar", "364001"), ("Junagadh", "Junagadh", "362001"),
    ]),
    ("Uttar Pradesh", 0.070, [
        ("Lucknow", "Lucknow", "226001"), ("Kanpur", "Kanpur Nagar", "208001"),
        ("Varanasi", "Varanasi", "221001"), ("Agra", "Agra", "282001"),
        ("Meerut", "Meerut", "250001"), ("Prayagraj", "Prayagraj", "211001"),
        ("Noida", "Gautam Buddha Nagar", "201301"),
    ]),
    ("Delhi", 0.052, [
        ("New Delhi", "New Delhi", "110001"), ("Dwarka", "South West Delhi", "110075"),
        ("Rohini", "North West Delhi", "110085"), ("Noida", "Gautam Buddha Nagar", "201301"),
        ("Gurugram", "Gurugram", "122001"),
    ]),
    ("Chhattisgarh", 0.040, [
        ("Raipur", "Raipur", "492001"), ("Bilaspur", "Bilaspur", "495001"),
        ("Durg", "Durg", "491001"), ("Bhilai", "Durg", "490001"),
        ("Korba", "Korba", "495677"),
    ]),
    ("Bihar", 0.034, [
        ("Patna", "Patna", "800001"), ("Gaya", "Gaya", "823001"),
        ("Bhagalpur", "Bhagalpur", "812001"), ("Muzaffarpur", "Muzaffarpur", "842001"),
    ]),
    ("Karnataka", 0.032, [
        ("Bengaluru", "Bengaluru Urban", "560001"), ("Mysuru", "Mysuru", "570001"),
        ("Hubballi", "Dharwad", "580001"), ("Mangaluru", "Dakshina Kannada", "575001"),
    ]),
    ("Telangana", 0.022, [
        ("Hyderabad", "Hyderabad", "500001"), ("Warangal", "Warangal", "506001"),
        ("Nizamabad", "Nizamabad", "503001"),
    ]),
    ("West Bengal", 0.018, [
        ("Kolkata", "Kolkata", "700001"), ("Howrah", "Howrah", "711101"),
        ("Siliguri", "Darjeeling", "734001"),
    ]),
    ("Punjab", 0.016, [
        ("Chandigarh", "Chandigarh", "160001"), ("Ludhiana", "Ludhiana", "141001"),
        ("Amritsar", "Amritsar", "143001"), ("Patiala", "Patiala", "147001"),
    ]),
    ("Haryana", 0.014, [
        ("Gurugram", "Gurugram", "122001"), ("Faridabad", "Faridabad", "121001"),
        ("Hisar", "Hisar", "125001"), ("Ambala", "Ambala", "133001"),
    ]),
    ("Odisha", 0.012, [
        ("Bhubaneswar", "Khordha", "751001"), ("Cuttack", "Cuttack", "753001"),
        ("Rourkela", "Sundargarh", "769001"),
    ]),
    ("Assam", 0.010, [
        ("Guwahati", "Kamrup Metropolitan", "781001"), ("Dibrugarh", "Dibrugarh", "786001"),
    ]),
    ("Other Indian states", 0.016, [
        ("Dehradun", "Dehradun", "248001"), ("Shimla", "Shimla", "171001"),
        ("Srinagar", "Srinagar", "190001"), ("Jammu", "Jammu", "180001"),
        ("Thiruvananthapuram", "Thiruvananthapuram", "695001"),
        ("Kochi", "Ernakulam", "682001"), ("Panaji", "North Goa", "403001"),
        ("Bhopal", "Bhopal", "462001"),
    ]),
]

# Small synthetic international presence so country analytics are demonstrable.
COUNTRIES: list[tuple[str, float, list[tuple[str, str, str]]]] = [
    ("Nepal", 0.38, [("Kathmandu", "Bagmati", "44600"), ("Biratnagar", "Koshi", "56600")]),
    ("Bangladesh", 0.20, [("Dhaka", "Dhaka", "1000"), ("Chattogram", "Chattogram", "4000")]),
    ("United Arab Emirates", 0.14, [("Dubai", "Dubai", "00000"), ("Abu Dhabi", "Abu Dhabi", "00000")]),
    ("Saudi Arabia", 0.09, [("Riyadh", "Riyadh", "11564"), ("Jeddah", "Makkah", "21442")]),
    ("United States", 0.07, [("New York", "New York", "10001"), ("Chicago", "Illinois", "60601")]),
    ("United Kingdom", 0.05, [("London", "Greater London", "E1 6AN"), ("Manchester", "Greater Manchester", "M1 2HG")]),
    ("Canada", 0.04, [("Toronto", "Ontario", "M5H 2N2"), ("Vancouver", "British Columbia", "V6B 1A1")]),
    ("Australia", 0.03, [("Sydney", "New South Wales", "2000"), ("Melbourne", "Victoria", "3000")]),
]

GIVEN_MALE = [
    "Aarav", "Aditya", "Advait", "Aryan", "Atharv", "Ayush", "Devansh", "Dhruv", "Gaurav",
    "Ishaan", "Jai", "Kabir", "Kian", "Krishna", "Neel", "Ojas", "Pranav", "Reyansh", "Rohan",
    "Rudra", "Siddharth", "Vihaan", "Vivaan", "Yuvan", "Anay", "Arnav", "Arjun", "Daksh",
    "Hriday", "Aadvik", "Aahan", "Rudransh",
]
GIVEN_FEMALE = [
    "Aanya", "Aarushi", "Aahana", "Aisha", "Ananya", "Anika", "Avni", "Bhavya", "Charvi",
    "Diya", "Divya", "Elina", "Esha", "Fatima", "Inaya", "Ira", "Kavya", "Kiara", "Meera",
    "Myra", "Navya", "Nisha", "Pooja", "Priya", "Riya", "Saanvi", "Samaira", "Sara", "Shreya",
    "Sneha", "Tanvi", "Tara", "Vanya", "Zara", "Maryam", "Zainab", "Lakshmi",
]
MUSLIM_SURNAMES = ["Khan", "Sheikh", "Ansari", "Ahmed", "Ali", "Hussain", "Mohd", "Pathan"]
MUSLIM_GIVEN_MALE = ["Mohammed", "Arman", "Faizan", "Sahil", "Rehan", "Adnan", "Zaid", "Yusuf"]
MUSLIM_GIVEN_FEMALE = ["Aisha", "Fatima", "Zainab", "Maryam", "Noor", "Iqra", "Sana", "Hira"]

SURNAMES_BY_REGION: dict[str, list[str]] = {
    "central": ["Sharma", "Verma", "Gupta", "Yadav", "Thakur", "Malviya", "Jain", "Soni",
                "Agarwal", "Bansal", "Rathore", "Sisodia", "Parmar", "Khatri", "Chauhan",
                "Patel", "Singh", "Kumar", "Mishra", "Tiwari", "Pandey", "Shukla", "Dubey"],
    "west": ["Patel", "Deshmukh", "Pawar", "Jadhav", "Kulkarni", "Shinde", "Patil", "More",
             "Sawant", "Joshi", "Shah", "Mehta", "Bhosale", "Mane", "Chavan"],
    "east": ["Bose", "Dutta", "Basu", "Chakraborty", "Ghosh", "Mukherjee", "Sen", "Das",
             "Roy", "Banerjee", "Singh", "Kumar", "Mahto", "Saha"],
    "south": ["Iyer", "Nair", "Reddy", "Rao", "Kumar", "Shetty", "Hegde", "Menon",
              "Pillai", "Murthy", "Srinivas", "Venkat", "Desai", "Acharya"],
    "north": ["Singh", "Gill", "Brar", "Sidhu", "Yadav", "Chauhan", "Rana", "Hooda",
              "Malhotra", "Kapoor", "Khanna", "Arora", "Aggarwal", "Saxena"],
    "intl": ["Khan", "Sheikh", "Ansari", "Rahman", "Ahmed", "Ali", "Hussain", "Mohamed"],
}

def _surname_pool(state: str, country: str) -> list[str]:
    if country != "India":
        return SURNAMES_BY_REGION["intl"]
    if state in ("Maharashtra", "Gujarat"):
        return SURNAMES_BY_REGION["west"]
    if state in ("West Bengal", "Bihar", "Odisha", "Assam"):
        return SURNAMES_BY_REGION["east"]
    if state in ("Karnataka", "Telangana"):
        return SURNAMES_BY_REGION["south"]
    if state in ("Punjab", "Haryana", "Uttar Pradesh", "Delhi", "Rajasthan"):
        return SURNAMES_BY_REGION["north"]
    return SURNAMES_BY_REGION["central"]  # Madhya Pradesh + Chhattisgarh + others

SCHOOL_PREFIX = [
    "Saraswati", "Vidya", "St. Mary's", "Model", "Central", "Navodaya", "Kendriya", "Surya",
    "Bal Bharati", "Delhi Public", "St. Xavier's", "Adarsh", "Shree", "Sanchi", "Greenfield",
    "Little Flower", "Modern", "Siddhartha", "Vivekananda", "Anand",
]
SCHOOL_SUFFIX = ["Vidyalaya", "School", "Academy", "Higher Secondary School", "Public School", "Inter College"]
SCHOOL_TYPES = ["CBSE", "ICSE", "State Board", "CBSE", "State Board", "ICSE", "Other"]
CLASSES = ["Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12"]
GENDERS = [("Male", 0.51), ("Female", 0.47), ("Other", 0.02)]
SOURCES_WEIGHTED = [
    ("Website", 0.26), ("Friend / Family", 0.18), ("School Visit", 0.14),
    ("Social Media", 0.12), ("Newspaper", 0.08), ("Other", 0.08),
    ("Alumni Referral", 0.07), ("Walk-in", 0.07),
]
YEARS = [2022, 2023, 2024, 2025, 2026]
YEAR_WEIGHTS = [0.176, 0.186, 0.197, 0.211, 0.230]  # gently increasing intake


def _weighted_choice(rng: random.Random, items: list[tuple[Any, float]]):
    total = sum(w for _, w in items)
    pick = rng.random() * total
    upto = 0.0
    for item, weight in items:
        upto += weight
        if pick <= upto:
            return item
    return items[-1][0]


def _region(rng: random.Random) -> tuple[str, str, str, str, str]:
    if rng.random() < 0.968:
        state = _weighted_choice(rng, [(s, w) for s, w, _ in INDIA_STATES])
        cities = next(c for s, _, c in INDIA_STATES if s == state)
        country = "India"
    else:
        country = _weighted_choice(rng, [(c, w) for c, w, _ in COUNTRIES])
        cities = next(city_list for name, _, city_list in COUNTRIES if name == country)
        state = "International"
    # Larger cities (listed first) draw proportionally more applicants.
    weights = [1.0 / (1.0 + i * 0.45) for i in range(len(cities))]
    city, district, pincode = rng.choices(cities, weights=weights, k=1)[0]
    return country, state, city, district, pincode


def _status_for_score(rng: random.Random, score: float | None) -> str:
    """Admission outcome correlated with entrance score (competitive intake)."""
    if score is None:
        return rng.choices(["Pending", "Waitlisted"], weights=[0.7, 0.3])[0]
    if score >= 395:
        return rng.choices(["Admitted", "Waitlisted", "Pending", "Not Admitted"], weights=[82, 10, 5, 3])[0]
    if score >= 340:
        return rng.choices(["Admitted", "Waitlisted", "Pending", "Not Admitted"], weights=[66, 16, 10, 8])[0]
    if score >= 285:
        return rng.choices(["Admitted", "Waitlisted", "Pending", "Not Admitted"], weights=[38, 24, 18, 20])[0]
    if score >= 220:
        return rng.choices(["Admitted", "Waitlisted", "Pending", "Not Admitted"], weights=[14, 18, 28, 40])[0]
    return rng.choices(["Admitted", "Waitlisted", "Pending", "Not Admitted"], weights=[3, 7, 30, 60])[0]


def generate_records(total: int, seed: int) -> list[dict[str, Any]]:
    """Return `total` fictional student records as flat dictionaries."""
    rng = random.Random(seed)
    records: list[dict[str, Any]] = []
    counter = 0

    for year, weight in zip(YEARS, YEAR_WEIGHTS):
        count = int(total * weight)
        if year == YEARS[-1]:
            count = total - len(records)
        year_records: list[dict[str, Any]] = []
        for _ in range(count):
            country, state, city, district, pincode = _region(rng)
            gender = _weighted_choice(rng, GENDERS)
            class_applied = rng.choice(CLASSES)
            class_index = CLASSES.index(class_applied)

            # Names match gender (and roughly, region).
            if rng.random() < 0.06:
                given = rng.choice(GIVEN_MALE if gender == "Male" else GIVEN_FEMALE + MUSLIM_GIVEN_FEMALE) \
                    if gender != "Male" else rng.choice(GIVEN_MALE + MUSLIM_GIVEN_MALE)
                surname = rng.choice(MUSLIM_SURNAMES)
            else:
                if gender == "Male":
                    given = rng.choice(GIVEN_MALE)
                elif gender == "Female":
                    given = rng.choice(GIVEN_FEMALE)
                else:
                    given = rng.choice(GIVEN_MALE + GIVEN_FEMALE)
                surname = rng.choice(_surname_pool(state, country))
            full_name = f"{given} {surname}"

            # Ability drives both previous percentage and entrance score,
            # so the three numbers behave like real applicant data.
            ability = rng.gauss(74, 11)
            prev_pct = round(max(42.0, min(99.0, ability + rng.gauss(0, 3))), 1)
            score = round(max(110.0, min(495.0, ability * 4.6 + rng.gauss(0, 42))), 1)
            percentage = round(score / 5.0, 1)  # score is out of 500
            status = _status_for_score(rng, score)

            # Age-appropriate date of birth: Class 6 ≈ 11 years old at admission.
            birth_year = year - (11 + class_index)
            dob = date(birth_year, rng.randint(1, 12), rng.randint(1, 28))

            # Applications open 1 Nov (previous year) to end of Feb, exam year.
            reg_date = date(year - 1, 11, 1) + timedelta(days=rng.randint(0, 119))

            # A small, realistic amount of missing data so quality checks are meaningful.
            roll = rng.random()
            if roll < 0.015:
                prev_pct = None
            elif roll < 0.022:
                pincode = ""
            elif roll < 0.027:
                score = None
                percentage = None
                status = "Pending"
            elif roll < 0.0295:
                dob = None

            school_name = f"{rng.choice(SCHOOL_PREFIX)} {rng.choice(SCHOOL_SUFFIX)}, {city}"

            year_records.append({
                "full_name": full_name,
                "gender": gender,
                "date_of_birth": dob,
                "class_applied": class_applied,
                "academic_year": f"{year}-{str(year + 1)[-2:]}",
                "exam_year": year,
                "exam_code": f"MVA-ENT-{year}",
                "country": country,
                "state": state,
                "district": district,
                "city": city,
                "pincode": pincode,
                "school_type": rng.choice(SCHOOL_TYPES),
                "previous_school": school_name,
                "entrance_score": score,
                "percentage": percentage,
                "previous_academic_percentage": prev_pct,
                "admission_status": status,
                "registration_date": reg_date,
                "source_referral": _weighted_choice(rng, SOURCES_WEIGHTED),
                "is_synthetic": True,
            })

        # Issue student/application IDs chronologically within the year,
        # the way a real admissions office would.
        year_records.sort(key=lambda r: r["registration_date"])
        for rec in year_records:
            counter += 1
            rec["student_id"] = f"MVA{year}{counter:06d}"
            rec["application_id"] = f"APP-{year}-{counter:06d}-{rng.randrange(16 ** 4):04X}"
            records.append(rec)

    rng.shuffle(records)
    return records
