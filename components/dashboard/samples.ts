// Sample posts and profiles for the feature pages until the API exists. All made up for the demo.
// University values are short names from components/landing/universities.ts.

export type Gender = "Anyone" | "Female only" | "Male only";

// ---- Commute ----

export type CommuteGroup = {
  id: string;
  from: string;
  to: string;
  days: string;
  time: string;
  mode: string;
  seatsLeft: number;
  seats: number;
  cost: string;
  members: string[];
  university: string;
  gender: Gender;
  note: string;
  /** The organiser keeps who is in the group private (visible to everyone when unset) */
  hideMembers?: boolean;
};

export type Ride = {
  id: string;
  from: string;
  to: string;
  when: string;
  mode: string;
  seatsLeft: number;
  cost: string;
  by: string;
  university: string;
  gender: Gender;
  note: string;
};

export const MODES = [
  "Shared CNG",
  "Uber / Pathao car",
  "Microbus",
  "Rickshaw",
  "Bus",
  "Bike",
];

export const commuteGroupsAll: CommuteGroup[] = [
  {
    id: "g1",
    from: "Mirpur 10",
    to: "BUET",
    days: "Sun to Thu",
    time: "8:10",
    mode: "Microbus",
    seatsLeft: 2,
    seats: 8,
    cost: "৳80 each way",
    members: [
      "Rafi Hasan",
      "Sadia Islam",
      "Nabil Karim",
      "Tasnim Ara",
      "Fahim Reza",
      "Ishrat Jahan",
    ],
    university: "BUET",
    gender: "Anyone",
    note: "Pickup at Mirpur 10 roundabout, Shah Ali side. We wait 3 minutes, no more.",
  },
  {
    id: "g2",
    from: "Uttara Sector 7",
    to: "NSU",
    days: "Sun to Thu",
    time: "7:30",
    mode: "Uber / Pathao car",
    seatsLeft: 1,
    seats: 4,
    cost: "About ৳190 each",
    members: ["Maliha Chowdhury", "Ayesha Siddiqua", "Nusrat Jahan"],
    university: "NSU",
    gender: "Female only",
    note: "We split the fare in the app. Looking for one more for the 7:30 ride.",
  },
  {
    id: "g3",
    from: "Dhanmondi 27",
    to: "Dhaka University",
    days: "Sun, Tue, Thu",
    time: "9:00",
    mode: "Shared CNG",
    seatsLeft: 1,
    seats: 3,
    cost: "৳60 each",
    members: ["Mahin Chowdhury", "Arif Hossain"],
    university: "DU",
    gender: "Male only",
    note: "Classes start 9:30 at Arts Faculty, we usually reach by 9:20.",
  },
  {
    id: "g4",
    from: "Bashundhara R/A",
    to: "AIUB",
    days: "Sat to Wed",
    time: "8:00",
    mode: "Microbus",
    seatsLeft: 4,
    seats: 10,
    cost: "৳2,400 a month",
    members: [
      "Sabbir Ahmed",
      "Lamia Akter",
      "Rifat Hossain",
      "Nadia Islam",
      "Tanzim Rahman",
      "Sumaiya Khan",
    ],
    university: "AIUB",
    gender: "Anyone",
    note: "Monthly microbus with a fixed driver. Pay at the start of each month.",
  },
  {
    id: "g5",
    from: "Mohammadpur",
    to: "BRAC University",
    days: "Sun to Thu",
    time: "8:20",
    mode: "Uber / Pathao car",
    seatsLeft: 2,
    seats: 4,
    cost: "About ৳150 each",
    members: ["Farhan Kabir", "Raisa Noor"],
    university: "BRACU",
    gender: "Anyone",
    note: "Meeting point Mohammadpur bus stand. Merul Badda campus.",
  },
  {
    id: "g6",
    from: "Chawkbazar",
    to: "CUET",
    days: "Sat to Wed",
    time: "7:15",
    mode: "Bus",
    seatsLeft: 3,
    seats: 6,
    cost: "Varsity bus, free",
    members: ["Imran Hossain", "Joy Barua", "Ruhul Amin"],
    university: "CUET",
    gender: "Male only",
    note: "We save seats for each other on the 7:15 university bus from GEC.",
  },
];

export const ridesAll: Ride[] = [
  {
    id: "r1",
    from: "BUET",
    to: "Uttara Sector 11",
    when: "Today, 17:30",
    mode: "Uber / Pathao car",
    seatsLeft: 2,
    cost: "About ৳220 each",
    by: "Nabil Karim",
    university: "BUET",
    gender: "Anyone",
    note: "Leaving after the CSE 206 lab. Can drop near Jasimuddin too.",
  },
  {
    id: "r2",
    from: "Dhaka University",
    to: "Sayedabad bus terminal",
    when: "Thursday, 15:00",
    mode: "Shared CNG",
    seatsLeft: 2,
    cost: "৳70 each",
    by: "Arif Hossain",
    university: "DU",
    gender: "Anyone",
    note: "Going home to Cumilla for the weekend, catching the 16:00 bus.",
  },
  {
    id: "r3",
    from: "NSU",
    to: "Dhanmondi 15",
    when: "Today, 18:10",
    mode: "Uber / Pathao car",
    seatsLeft: 3,
    cost: "About ৳160 each",
    by: "Maliha Chowdhury",
    university: "NSU",
    gender: "Female only",
    note: "After the evening section. Women only, I'll share the trip in the app.",
  },
  {
    id: "r4",
    from: "Jahangirnagar University",
    to: "Farmgate",
    when: "Tomorrow, 8:45",
    mode: "Bus",
    seatsLeft: 4,
    cost: "Bus fare",
    by: "Tanvir Islam",
    university: "JU",
    gender: "Anyone",
    note: "Anyone going for the BUP seminar? We can take the Baishakhi bus together.",
  },
  {
    id: "r5",
    from: "SUST main gate",
    to: "Sylhet railway station",
    when: "Friday, 9:00",
    mode: "Shared CNG",
    seatsLeft: 2,
    cost: "৳50 each",
    by: "Priyanka Das",
    university: "SUST",
    gender: "Female only",
    note: "Catching the Parabat Express to Dhaka.",
  },
];

// ---- Accommodation ----

export const PLACE_TYPES = [
  "Seat",
  "Room",
  "Flat",
  "Hostel",
  "Sublet",
] as const;
export type PlaceType = (typeof PLACE_TYPES)[number];

export type Listing = {
  id: string;
  type: PlaceType;
  title: string;
  area: string;
  rent: number;
  for: Gender;
  near: string;
  distance: string;
  amenities: string[];
  by: string;
  time: string;
  details: string;
  image?: string;
  images?: string[];
};

export type Wanted = {
  id: string;
  type: PlaceType;
  areas: string;
  budget: number;
  for: Gender;
  moveIn: string;
  by: string;
  university: string;
  time: string;
  note: string;
};

export const listingsAll: Listing[] = [
  {
    id: "l1",
    type: "Seat",
    title: "Seat in a shared flat",
    area: "Palashi",
    rent: 4500,
    for: "Male only",
    near: "BUET",
    distance: "5 min walk",
    amenities: ["Wi-Fi", "Meal system", "Filtered water"],
    by: "Fahim Reza",
    time: "2 h ago",
    details:
      "Two students per room, four rooms. Meals ৳3,000 a month extra if you want them.",
    image: "/accommodation/seat.jpg",
    images: ["/accommodation/seat.jpg", "/accommodation/seat-2.jpg", "/accommodation/study-desk.jpg"],
  },
  {
    id: "l2",
    type: "Room",
    title: "Single room with attached bath",
    area: "Azimpur",
    rent: 7000,
    for: "Female only",
    near: "DU",
    distance: "10 min by rickshaw",
    amenities: ["Attached bath", "Balcony", "Gas line"],
    by: "Sadia Islam",
    time: "5 h ago",
    details: "In a family flat, quiet building. Gate closes at 10:30 pm.",
    image: "/accommodation/room.jpg",
    images: ["/accommodation/room.jpg", "/accommodation/room-2.jpg", "/accommodation/study-desk.jpg"],
  },
  {
    id: "l3",
    type: "Flat",
    title: "2-bed flat for four students",
    area: "Bashundhara Block C",
    rent: 22000,
    for: "Anyone",
    near: "NSU",
    distance: "8 min walk",
    amenities: ["Lift", "Generator", "Security guard", "Parking"],
    by: "Rifat Hossain",
    time: "Yesterday",
    details:
      "Owner rents to students only. Two months' advance. Available from 1 January.",
    image: "/accommodation/flat.jpg",
    images: ["/accommodation/flat.jpg", "/accommodation/flat-2.jpg", "/accommodation/sublet-2.jpg"],
  },
  {
    id: "l4",
    type: "Hostel",
    title: "Women's hostel, AC and non-AC rooms",
    area: "Mohakhali DOHS",
    rent: 9500,
    for: "Female only",
    near: "BRACU",
    distance: "15 min by bus",
    amenities: ["AC option", "Three meals", "CCTV", "Laundry"],
    by: "Raisa Noor",
    time: "Yesterday",
    details:
      "I'm moving out at the end of the semester. The warden keeps a waiting list, I can introduce you.",
    image: "/accommodation/hostel.jpg",
    images: ["/accommodation/hostel.jpg", "/accommodation/hostel-2.jpg", "/accommodation/seat-2.jpg"],
  },
  {
    id: "l5",
    type: "Sublet",
    title: "Room sublet for two months",
    area: "Kuril",
    rent: 6000,
    for: "Male only",
    near: "AIUB",
    distance: "12 min walk",
    amenities: ["Furnished", "Wi-Fi"],
    by: "Sabbir Ahmed",
    time: "2 days ago",
    details:
      "Going home for internship, January and February. Bed, table and fan included.",
    image: "/accommodation/sublet.jpg",
    images: ["/accommodation/sublet.jpg", "/accommodation/sublet-2.jpg", "/accommodation/room-2.jpg"],
  },
  {
    id: "l6",
    type: "Seat",
    title: "Seat in a mess",
    area: "Kumargaon",
    rent: 2500,
    for: "Male only",
    near: "SUST",
    distance: "7 min walk",
    amenities: ["Meal system", "Wi-Fi"],
    by: "Imran Hossain",
    time: "3 days ago",
    details: "Third-years in the mess. Meal manager rotates every month.",
    image: "/accommodation/seat-2.jpg",
    images: ["/accommodation/seat-2.jpg", "/accommodation/seat.jpg", "/accommodation/hostel-2.jpg"],
  },
  {
    id: "l7",
    type: "Room",
    title: "Room in a three-room flat",
    area: "Shyamoli",
    rent: 8000,
    for: "Anyone",
    near: "DIU",
    distance: "20 min by bus",
    amenities: ["Balcony", "Gas line", "Lift"],
    by: "Lamia Akter",
    time: "4 days ago",
    details: "Flatmates are two DIU students. Bills split three ways.",
    image: "/accommodation/room-2.jpg",
    images: ["/accommodation/room-2.jpg", "/accommodation/room.jpg", "/accommodation/flat-2.jpg"],
  },
];

export const wantedAll: Wanted[] = [
  {
    id: "w1",
    type: "Seat",
    areas: "Palashi, Lalbagh or Azimpur",
    budget: 5000,
    for: "Male only",
    moveIn: "From 1 January",
    by: "Ruhul Amin",
    university: "BUET",
    time: "1 h ago",
    note: "Level 1 student, non-smoker. Prefer a flat with other BUET students.",
  },
  {
    id: "w2",
    type: "Room",
    areas: "Dhanmondi or Mohammadpur",
    budget: 9000,
    for: "Female only",
    moveIn: "As soon as possible",
    by: "Ayesha Siddiqua",
    university: "ULAB",
    time: "4 h ago",
    note: "A single room near Satmasjid Road would be ideal. Happy to share kitchen.",
  },
  {
    id: "w3",
    type: "Flat",
    areas: "Bashundhara or Badda",
    budget: 25000,
    for: "Anyone",
    moveIn: "February",
    by: "Farhan Kabir",
    university: "NSU",
    time: "Yesterday",
    note: "Four of us from the same batch looking for a 2 or 3-bed flat together.",
  },
  {
    id: "w4",
    type: "Hostel",
    areas: "Near Shahbag or Nilkhet",
    budget: 7000,
    for: "Female only",
    moveIn: "From 15 January",
    by: "Tasnim Ara",
    university: "DU",
    time: "2 days ago",
    note: "Waiting for a hall seat, need somewhere for one semester.",
  },
  {
    id: "w5",
    type: "Flat",
    areas: "Bashundhara R/A, near NSU",
    budget: 9000,
    for: "Female only",
    moveIn: "From 15 January",
    by: "Sumaiya Rahman",
    university: "NSU",
    time: "3 days ago",
    note: "Two of us, looking for a third flatmate or a small 2-bed flat.",
  },
  {
    id: "w6",
    type: "Sublet",
    areas: "Mohakhali or Banani",
    budget: 6000,
    for: "Anyone",
    moveIn: "For January and February",
    by: "Tanvir Hasan",
    university: "BRACU",
    time: "4 days ago",
    note: "Internship in Gulshan for two months, need a short stay.",
  },
];

// ---- Marketplace ----

export const CATEGORIES = [
  "Books",
  "Electronics",
  "Lab and tools",
  "Furniture",
  "Fashion",
  "Stationery",
  "Sports and cycles",
  "Hostel essentials",
] as const;
export type Category = (typeof CATEGORIES)[number];
export const CONDITIONS = ["New", "Like new", "Good", "Fair"] as const;

export type Product = {
  id: string;
  title: string;
  category: Category;
  price: number;
  condition: (typeof CONDITIONS)[number];
  university: string;
  by: string;
  posted: number; // hours ago, for sorting
  description: string;
  negotiable: boolean;
  image?: string;
};

const p = (
  id: string,
  title: string,
  category: Category,
  price: number,
  condition: Product["condition"],
  university: string,
  by: string,
  posted: number,
  description: string,
  negotiable = false,
  image?: string,
): Product => ({
  id,
  title,
  category,
  price,
  condition,
  university,
  by,
  posted,
  description,
  negotiable,
  image,
});

export const productsAll: Product[] = [
  p(
    "m1",
    "Casio fx-991EX calculator",
    "Electronics",
    1200,
    "Like new",
    "BUET",
    "Nabil Karim",
    2,
    "Used for one term. Comes with the cover. Allowed in BUET exams.",
    false,
    "/marketplace/casio-fx991ex.jpg",
  ),
  p(
    "m2",
    "Thomas' Calculus (14th ed.)",
    "Books",
    550,
    "Good",
    "DU",
    "Arif Hossain",
    5,
    "SI units edition. Pencil notes in the integration chapters, otherwise clean.",
    true,
    "/marketplace/thomas-calculus.jpg",
  ),
  p(
    "m3",
    "Arduino Uno starter kit",
    "Lab and tools",
    900,
    "Good",
    "BUET",
    "Fahim Reza",
    20,
    "Board, breadboard, jumper wires, sensors and a servo. One LED missing.",
    false,
    "/marketplace/arduino.jpg",
  ),
  p(
    "m4",
    "Study table with shelf",
    "Furniture",
    2500,
    "Good",
    "NSU",
    "Rifat Hossain",
    26,
    "Pick up from Bashundhara Block C. Fits a 15-inch laptop and a monitor.",
    true,
    "/marketplace/furniture.jpg",
  ),
  p(
    "m5",
    "Lab coat, size M",
    "Lab and tools",
    300,
    "Like new",
    "DU",
    "Tasnim Ara",
    30,
    "Worn twice for the chemistry practical.",
    false,
    "/marketplace/lab-coat.jpg",
  ),
  p(
    "m6",
    "Sony WH-CH520 wireless headphones",
    "Electronics",
    3200,
    "Like new",
    "AIUB",
    "Sabbir Ahmed",
    3,
    "Black, used for two months. Around 50 hours of battery, USB-C cable included.",
    true,
    "/marketplace/sony-headphones.jpg",
  ),
  p(
    "m7",
    "Mountain bike, 26 inch",
    "Sports and cycles",
    9500,
    "Good",
    "JU",
    "Tanvir Islam",
    48,
    "Gear shifter serviced last month. Lock included.",
    true,
    "/marketplace/mountain-bike.jpg",
  ),
  p(
    "m8",
    "Introduction to Algorithms (CLRS)",
    "Books",
    700,
    "Like new",
    "BRACU",
    "Farhan Kabir",
    8,
    "Local print, clean pages.",
    false,
    "/marketplace/clrs-3rd-ed.jpg",
  ),
  p(
    "m9",
    "Rechargeable table fan",
    "Hostel essentials",
    1800,
    "Good",
    "SUST",
    "Imran Hossain",
    50,
    "Runs about four hours on battery during load shedding.",
    false,
    "/marketplace/rechargeable-fan.jpg",
  ),
  p(
    "m10",
    "Drafting set and T-square",
    "Stationery",
    550,
    "Good",
    "BUET",
    "Ishrat Jahan",
    72,
    "For the first-year drawing sessional.",
    false,
    "/marketplace/drafting-set.jpg",
  ),
  p(
    "m11",
    "Graphing paper pads, pack of 5",
    "Stationery",
    200,
    "New",
    "CUET",
    "Joy Barua",
    12,
    "Bought extra, still sealed.",
    false,
    "/marketplace/graph-paper.jpg",
  ),
  p(
    "m12",
    "Electric kettle, 1.5 L",
    "Hostel essentials",
    900,
    "Like new",
    "NSU",
    "Maliha Chowdhury",
    6,
    "Used for a month before I moved home.",
    false,
    "/marketplace/hostel-essentials.jpg",
  ),
  p(
    "m13",
    "Formal blazer, navy, size 40",
    "Fashion",
    2200,
    "Like new",
    "IUB",
    "Nusrat Jahan",
    30,
    "Worn for two presentations.",
    true,
    "/marketplace/blazer.jpg",
  ),
  p(
    "m14",
    "Raspberry Pi 4, 4 GB",
    "Electronics",
    7800,
    "Good",
    "IUT",
    "Rakib Hasan",
    14,
    "With case, fan and a 32 GB card.",
    false,
    "/marketplace/raspberry-pi.jpg",
  ),
  p(
    "m15",
    "Badminton racket pair with cover",
    "Sports and cycles",
    900,
    "Good",
    "RUET",
    "Shuvo Saha",
    90,
    "Two rackets, strings still tight, fresh grips. Shuttles not included.",
    false,
    "/marketplace/badminton-rackets.jpg",
  ),
  p(
    "m16",
    "Mattress, single, 4 inch",
    "Hostel essentials",
    1500,
    "Good",
    "DU",
    "Mahin Chowdhury",
    60,
    "Pick up from Azimpur. Clean, no stains.",
    false,
    "/marketplace/foam-mattress.jpg",
  ),
  p(
    "m17",
    "Digital multimeter",
    "Lab and tools",
    850,
    "Like new",
    "KUET",
    "Nadia Islam",
    9,
    "Auto-ranging. Probes included.",
    false,
    "/marketplace/multimeter.jpg",
  ),
  p(
    "m18",
    "Panjabi, cotton, size L",
    "Fashion",
    800,
    "New",
    "CU",
    "Ruhul Amin",
    40,
    "Tags still on. Wrong size for me.",
    false,
    "/marketplace/panjabi-white.jpg",
  ),
  p(
    "m19",
    "Financial Accounting, Weygandt",
    "Books",
    500,
    "Good",
    "NSU",
    "Ayesha Siddiqua",
    18,
    "BBA first year text. Some notes in pencil.",
    true,
    "/marketplace/weygandt-accounting.jpg",
  ),
  p(
    "m20",
    "27-inch monitor, 1440p",
    "Electronics",
    18500,
    "Like new",
    "BUET",
    "Rafi Hasan",
    4,
    "Six months old, box and warranty card included.",
    true,
    "/marketplace/monitor-27in.jpg",
  ),
];

// ---- Lost and found ----

export const LF_CATEGORIES = [
  "ID and cards",
  "Electronics",
  "Keys",
  "Bags and wallets",
  "Books and notes",
  "Clothing",
  "Other",
] as const;
export type LfCategory = (typeof LF_CATEGORIES)[number];

export type LfPost = {
  id: string;
  kind: "lost" | "found";
  item: string;
  category: LfCategory;
  where: string;
  when: string;
  description: string;
  by: string;
  university: string;
  image?: string;
};

export const lostFoundAll: LfPost[] = [
  {
    id: "lf1",
    kind: "lost",
    item: "Student ID card",
    category: "ID and cards",
    where: "Central library, 3rd floor",
    when: "Yesterday, about 4 pm",
    description: "BUET ID in a navy holder on a blue lanyard. My metro card is tucked behind it.",
    by: "Tasnim Ara",
    university: "BUET",
    image: "/lost-found/student-id-lanyard.jpg",
  },
  {
    id: "lf2",
    kind: "found",
    item: "Black umbrella",
    category: "Other",
    where: "TSC canteen",
    when: "Today, 1 pm",
    description:
      "Left on a chair near the window. With the canteen manager now.",
    by: "Arif Hossain",
    university: "DU",
    image: "/lost-found/black-umbrella.jpg",
  },
  {
    id: "lf3",
    kind: "lost",
    item: "AirPods case (white)",
    category: "Electronics",
    where: "Bus from Uttara to NSU",
    when: "Monday morning",
    description:
      "Has a small sticker of a cat. Only the case, the buds were in my ears.",
    by: "Maliha Chowdhury",
    university: "NSU",
    image: "/lost-found/airpods-case.jpg",
  },
  {
    id: "lf4",
    kind: "found",
    item: "Bunch of keys",
    category: "Keys",
    where: "ECE building, room 302",
    when: "Today, 11 am",
    description:
      "Keys on a red house-shaped keyring. Tell me the keyring's shape to claim.",
    by: "Nabil Karim",
    university: "BUET",
    image: "/lost-found/key-bunch.jpg",
  },
  {
    id: "lf5",
    kind: "lost",
    item: "Data Structures notebook",
    category: "Books and notes",
    where: "Cafeteria, ground floor",
    when: "Sunday",
    description:
      "Green spiral notebook, weeks 1 to 8 of lecture notes. Name on the first page.",
    by: "Rakib Hasan",
    university: "IUT",
    image: "/lost-found/spiral-notebook.jpg",
  },
  {
    id: "lf6",
    kind: "found",
    item: "Wallet, brown leather",
    category: "Bags and wallets",
    where: "Library entrance",
    when: "Yesterday",
    description:
      "Handed to the library desk. Describe what's inside to claim it.",
    by: "Priyanka Das",
    university: "SUST",
    image: "/lost-found/brown-wallet.jpg",
  },
  {
    id: "lf7",
    kind: "lost",
    item: "Grey hoodie",
    category: "Clothing",
    where: "Basketball court",
    when: "Last Thursday",
    description:
      "Grey zip hoodie, size M, BUET Robotics Society logo on the back.",
    by: "Fahim Reza",
    university: "BUET",
    image: "/lost-found/grey-hoodie.jpg",
  },
  {
    id: "lf8",
    kind: "found",
    item: "Casio scientific calculator",
    category: "Electronics",
    where: "Exam hall 2",
    when: "Today, after the midterm",
    description:
      "Name scratched off. Tell me what's written on the back cover.",
    by: "Lamia Akter",
    university: "AIUB",
    image: "/lost-found/casio-fx991es.jpg",
  },
  {
    id: "lf9",
    kind: "lost",
    item: "Hall room key with a brass tag",
    category: "Keys",
    where: "Between the hall gate and the mosque",
    when: "This morning",
    description: "Single key on a round brass tag marked 305. Dropped it on the way back from Fajr.",
    by: "Arif Hossain",
    university: "DU",
    image: "/lost-found/room-key-tag.jpg",
  },
  {
    id: "lf10",
    kind: "lost",
    item: "Black wallet",
    category: "Bags and wallets",
    where: "Rickshaw from Nilkhet to TSC",
    when: "Tuesday evening",
    description: "Has my NID copy and a library card.",
    by: "Nadia Islam",
    university: "DU",
    image: "/lost-found/black-wallet.jpg",
  },
  {
    id: "lf11",
    kind: "lost",
    item: "Thermodynamics textbook",
    category: "Books and notes",
    where: "ME building, room 305",
    when: "Last week",
    description: "Cengel, 9th edition, lots of pencil notes in chapter 4.",
    by: "Shuvo Saha",
    university: "RUET",
    image: "/lost-found/thermo-textbook.jpg",
  },
  {
    id: "lf12",
    kind: "found",
    item: "Blue water bottle",
    category: "Other",
    where: "Library reading room",
    when: "Yesterday",
    description: "Steel bottle with stickers. With the library front desk.",
    by: "Priyanka Das",
    university: "SUST",
    image: "/lost-found/blue-bottle.jpg",
  },
  {
    id: "lf13",
    kind: "found",
    item: "Earbuds in a white case",
    category: "Electronics",
    where: "University bus, route 4",
    when: "Monday morning",
    description: "Tell me the brand and the colour of the buds to claim them.",
    by: "Joy Barua",
    university: "CUET",
    image: "/lost-found/white-earbuds.jpg",
  },
  {
    id: "lf14",
    kind: "found",
    item: "Library card",
    category: "ID and cards",
    where: "Photocopy shop by the gate",
    when: "Today",
    description: "Left at the counter. I've kept it, the shop has my number.",
    by: "Imran Hossain",
    university: "IUB",
    image: "/lost-found/library-card.jpg",
  },
];

// ---- Find Peers ----

export type Student = {
  id: string;
  name: string;
  username: string;
  university: string;
  department: string;
  year: string;
  skills: string[];
  lookingFor: string;
  bio: string;
  avatar: string;
  supporterBadge?: boolean;
};

export const students: Student[] = [
  {
    id: "nafisa",
    name: "Nafisa Rahman",
    username: "nafisa.r",
    university: "BUET",
    department: "CSE",
    year: "3rd year",
    skills: ["React", "TypeScript", "Figma", "UI design"],
    lookingFor: "Hackathon team",
    bio: "Front-end and design. Won the BUET CSE Fest UI challenge last year.",
    avatar: "/people/nafisa.rahman.jpg",
  },
  {
    id: "rafi",
    name: "Rafi Hasan",
    username: "rafi_h",
    university: "BUET",
    department: "EEE",
    year: "2nd year",
    skills: ["Arduino", "C", "PCB design", "MATLAB"],
    lookingFor: "Robotics project",
    bio: "Building a line-follower for the next national robotics contest.",
    avatar: "/people/rafi.hasan.jpg",
  },
  {
    id: "sadia",
    name: "Sadia Islam",
    username: "sadia.islam",
    university: "DU",
    department: "Economics",
    year: "3rd year",
    skills: ["Stata", "Research", "Excel", "Writing"],
    lookingFor: "Research partner",
    bio: "Working on household survey data. Looking for someone good with R or Python.",
    avatar: "/people/sadia.islam.jpg",
  },
  {
    id: "mahin",
    name: "Mahin Chowdhury",
    username: "mahin_c",
    university: "DU",
    department: "Finance",
    year: "4th year",
    skills: ["Excel", "Financial modelling", "Public speaking"],
    lookingFor: "Case competition team",
    bio: "Two-time case competition finalist. Need a designer and a data person.",
    avatar: "/people/mahin.chowdhury.jpg",
  },
  {
    id: "arif",
    name: "Arif Hossain",
    username: "arif.h",
    university: "DU",
    department: "Physics",
    year: "2nd year",
    skills: ["Python", "Data analysis", "LaTeX"],
    lookingFor: "Study group",
    bio: "Quantum mechanics study group on Thursdays, all welcome.",
    avatar: "/people/arif.hossain.jpg",
  },
  {
    id: "maliha",
    name: "Maliha Chowdhury",
    username: "maliha.c",
    university: "NSU",
    department: "CSE",
    year: "4th year",
    skills: ["Python", "Machine learning", "PyTorch", "SQL"],
    lookingFor: "Thesis partner",
    bio: "Thesis on Bangla speech recognition. Need help with data collection.",
    avatar: "/people/maliha.chowdhury.jpg",
  },
  {
    id: "farhan",
    name: "Farhan Kabir",
    username: "farhan_k",
    university: "BRACU",
    department: "BBA",
    year: "3rd year",
    skills: ["Marketing", "Canva", "Public speaking"],
    lookingFor: "Startup co-founder",
    bio: "Running a campus delivery idea, looking for a technical co-founder.",
    avatar: "/people/farhan.kabir.jpg",
  },
  {
    id: "rakib",
    name: "Rakib Hasan",
    username: "rakib.h",
    university: "IUT",
    department: "CSE",
    year: "3rd year",
    skills: ["Flutter", "Firebase", "Kotlin"],
    lookingFor: "App project",
    bio: "Shipped two apps on the Play Store. Happy to mentor first-years.",
    avatar: "/people/rakib.hasan.jpg",
  },
  {
    id: "priyanka",
    name: "Priyanka Das",
    username: "priyanka.d",
    university: "SUST",
    department: "Statistics",
    year: "2nd year",
    skills: ["R", "Statistics", "Data visualization"],
    lookingFor: "Research partner",
    bio: "Interested in public health data. Can help with survey design.",
    avatar: "/people/priyanka.das.jpg",
  },
  {
    id: "lamia",
    name: "Lamia Akter",
    username: "lamia.a",
    university: "AIUB",
    department: "Architecture",
    year: "4th year",
    skills: ["AutoCAD", "SketchUp", "Rendering", "Figma"],
    lookingFor: "Design competition",
    bio: "Sustainable housing. Entering the national design competition in March.",
    avatar: "/people/lamia.akter.jpg",
  },
  {
    id: "joy",
    name: "Joy Barua",
    username: "joy_b",
    university: "CUET",
    department: "Mechanical",
    year: "3rd year",
    skills: ["SolidWorks", "ANSYS", "3D printing"],
    lookingFor: "Formula student team",
    bio: "Chassis lead for the CUET formula student car.",
    avatar: "/people/joy.barua.jpg",
  },
  {
    id: "nusrat",
    name: "Nusrat Jahan",
    username: "nusrat.j",
    university: "IUB",
    department: "Media and Communication",
    year: "2nd year",
    skills: ["Video editing", "Photography", "Writing"],
    lookingFor: "Club event crew",
    bio: "I make the videos for half the clubs on campus.",
    avatar: "/people/nusrat.jahan.jpg",
  },
  {
    id: "imran",
    name: "Imran Hossain",
    username: "imran_h",
    university: "SUST",
    department: "Software Engineering",
    year: "4th year",
    skills: ["Go", "Docker", "PostgreSQL", "Backend"],
    lookingFor: "Hackathon team",
    bio: "Backend and infrastructure. ICPC regionalist.",
    avatar: "/people/imran.hossain.jpg",
  },
  {
    id: "tasnim",
    name: "Tasnim Ara",
    username: "tasnim.ara",
    university: "DU",
    department: "Pharmacy",
    year: "1st year",
    skills: ["Biology", "Research", "Writing"],
    lookingFor: "Study group",
    bio: "Organic chemistry is hard. Let's study together.",
    avatar: "/people/tasnim.ara.jpg",
  },
  {
    id: "shuvo",
    name: "Shuvo Saha",
    username: "shuvo_s",
    university: "RUET",
    department: "Civil",
    year: "4th year",
    skills: ["AutoCAD", "ETABS", "Surveying"],
    lookingFor: "Thesis partner",
    bio: "Thesis on low-cost flood-resistant housing in the north.",
    avatar: "/people/shuvo.saha.jpg",
  },
  {
    id: "nadia",
    name: "Nadia Islam",
    username: "nadia.i",
    university: "KUET",
    department: "EEE",
    year: "3rd year",
    skills: ["MATLAB", "Power systems", "Python"],
    lookingFor: "Research partner",
    bio: "Solar microgrids for char areas. Looking for a co-author.",
    avatar: "/people/nadia.islam.jpg",
  },
];

/** Who you're connected to, who asked you, and who you asked, before you change anything */
export const initialPeers = {
  connections: ["nafisa", "rafi", "sadia"],
  incoming: ["mahin", "maliha"],
  sent: ["joy"],
};
