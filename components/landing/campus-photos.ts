// Keyed by lowercased short name. Campus photos in public/campus/<short>.webp, from Wikimedia Commons (free licences; most CC BY-SA, which require this credit).
// Most are from Wikimedia Commons; a few (credited "© <university>") are from the university's own website.
// The rest (license "©", artist = the host) were found through Google Images, from university sites and news outlets.
// Universities with no suitable photo have none.
export const campusPhotos: Record<
  string,
  { artist: string; license: string; source: string }
> = {
  du: {
    artist: "Wasiul Bahar",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Basunia_gate,_du.jpg",
  },
  buet: {
    artist: "Sajid Muhaimin Choudhury (Smcbuet)",
    license: "CC BY-SA 3.0",
    source: "https://commons.wikimedia.org/wiki/File:ECE_Building,_BUET.jpg",
  },
  ru: {
    artist: "Musfiq munna",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:A_Road_Of_RU.jpg",
  },
  cu: {
    artist: "Mehediabedin",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:University_of_Chittagong_2023_03.jpg",
  },
  ju: {
    artist: "Syed Sajidul Islam",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Alpona_on_Jahangirnagar_University_campus_(2).jpg",
  },
  ku: {
    artist: "Fatima.nisha",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Khulna_University_lake.jpg",
  },
  sust: {
    artist: "Shahriar Kabir Pavel",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Central_Auditorium,_SUST.jpg",
  },
  bau: {
    artist: "Ibrahim Husain Meraj",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Narrow_road_inside_Bangladesh_Agricultural_University,_Mymensingh_02.JPG",
  },
  cuet: {
    artist: "Mehediabedin",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Chittagong_University_of_Engineering_%26_Technology_01.jpg",
  },
  ruet: {
    artist: "NahidMuntasirRifat",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Central_Mosque_RUET.jpg",
  },
  kuet: {
    artist: "Asifkarimsifat",
    license: "CC0",
    source:
      "https://commons.wikimedia.org/wiki/File:Asif_Karim_Sifat%2721_Rokeya_Hall.jpg",
  },
  duet: {
    artist: "Shuvomzr",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Bangabandhu_Hall_DUET.jpg",
  },
  jnu: {
    artist: "Md. Ekram Hossain Bhuiyan",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Shaheed_Minar_of_Jagannath_University.jpg",
  },
  cou: {
    artist: "কামরুল ইসলাম শাহীন",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Comilla_University_campus.jpg",
  },
  iu: {
    artist: "Mahmudul Hasan Arif",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Main_gate_IU.jpg",
  },
  bup: {
    artist: "Rezaur R. Deepto",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:BUP_Campus_Aerial_View_2.jpg",
  },
  mist: {
    artist: "Sajid86",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Faculty_Tower-2.jpg",
  },
  brur: {
    artist: "Bishalprantoroy",
    license: "CC BY-SA 3.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Academic_Buildings_Of_Begum_Rokeya_University,_Rangpur.jpg",
  },
  hstu: {
    artist: "Jubair Bin Iqbal",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Saheed_Minar_at_HSTU.jpg",
  },
  mbstu: {
    artist: "Mzz Tanmay",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Academic_building_at_Mawlana_Bhashani_Science_and_Technology_University_01.jpg",
  },
  pust: {
    artist: "Nashir3072rony",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:PUST_Campus.jpg",
  },
  nstu: {
    artist: "আহসান হাবীব",
    license: "CC BY-SA 3.0",
    source:
      "https://commons.wikimedia.org/wiki/File:A_view_of_NSTU_form_University%27s_lake-2.jpg",
  },
  jkkniu: {
    artist: "Jubair Sayeed Linas",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:JKKNIU_Top_View.jpg",
  },
  sau: {
    artist: "Asivechowdhury",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Sher-e-Bangla_Agricultural_University_06.jpg",
  },
  nsu: {
    artist: "খালিদ জে. হোসেইন",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:NSU_Campus_1.jpg",
  },
  bracu: {
    artist: "BRAC University",
    license: "© BRAC University",
    source: "https://www.bracu.ac.bd/student-life/brac-university-campus",
  },
  iub: {
    artist: "A S M Jobaer",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Central_amphitheater_and_courtyard_of_Independent_University,_Bangladesh_(IUB),_Dhaka_02.jpg",
  },
  aiub: {
    artist: "Pro-Vc AIUB",
    license: "CC BY 4.0",
    source: "https://commons.wikimedia.org/wiki/File:AIUB_Campus_1.jpg",
  },
  ewu: {
    artist: "Lahsim Niasoh",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:East_West_University_Dhaka_Building.jpg",
  },
  iut: {
    artist: "Ibrahim Husain Meraj",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Buildings_in_IUT.JPG",
  },
  aust: {
    artist: "মো: জনি হোসেন",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:AUST_Building.jpg",
  },
  ulab: {
    artist: "Maruf Hossain",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Main_gate_of_ULAB.jpg",
  },
  uiu: {
    artist: "BD.HTTTPS",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:UIU_Campus.jpg",
  },
  diu: {
    artist: "Arif98741",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Daffodil_International_University_Playground_Ashulia_Campus.JPG",
  },
  auw: {
    artist: "Moheen Reeyad",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Entrance,_Asian_University_for_Women_(01).jpg",
  },
  iiuc: {
    artist: "Mohammed Galib Hasan",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:IIUC_Hazrat_Uthman_(R)_Hall(2).jpg",
  },
  bu: {
    artist: "Rihan Raihan",
    license: "CC BY 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Barishal_University_Campus_Panoroma.jpg",
  },
  just: {
    artist: "Jashore University of Science and Technology",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Jashore_University_of_Science_and_Technology_Monogram.png",
  },
  cvasu: {
    artist: "Tanweer Morshed",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Second_Campus_of_Chittagong_Veterinary_and_Animal_Sciences_University.jpg",
  },
  bsmrau: {
    artist: "Bangabandhu Sheikh Mujibur Rahman Agricultural University",
    license: "© the university's website",
    source: "https://gau.edu.bd/",
  },
  mu: {
    artist: "Bangladesh Medical University",
    license: "© the university's website",
    source: "https://www.bmu.ac.bd/",
  },
  gau: {
    artist: "Gazipur Agricultural University",
    license: "© the university's website",
    source: "https://gau.edu.bd/",
  },
  cmu: {
    artist: "Chittagong Medical University",
    license: "© the university's website",
    source: "https://cmu.edu.bd/",
  },
  rabu: {
    artist: "Rabindra University, Bangladesh",
    license: "© the university's website",
    source: "https://rub.ac.bd/",
  },
  bstu: {
    artist: "Bogra Science and Technology University",
    license: "© the university's website",
    source: "https://bstu.ac.bd/",
  },
  dhaiu: {
    artist: "Dhaka International University",
    license: "© the university's website",
    source: "https://diu.ac/",
  },
  bang: {
    artist: "Bangladesh University",
    license: "© the university's website",
    source: "https://bu.edu.bd/",
  },
  lu: {
    artist: "Leading University",
    license: "© the university's website",
    source: "https://lus.ac.bd/",
  },
  citu: {
    artist: "City University",
    license: "© the university's website",
    source: "https://cityuniversity.ac.bd/",
  },
  eu: {
    artist: "Eastern University",
    license: "© the university's website",
    source: "https://easternuni.edu.bd/",
  },
  rud: {
    artist: "Royal University of Dhaka",
    license: "© the university's website",
    source: "https://www.royal.edu.bd/",
  },
  zsust: {
    artist: "Z.H Sikder University of Science & Technology",
    license: "© the university's website",
    source: "https://zhsust.ac.bd/",
  },
  pciu: {
    artist: "Port City International University",
    license: "© the university's website",
    source: "https://portcity.edu.bd/",
  },
  ndu: {
    artist: "Notre Dame University Bangladesh",
    license: "© the university's website",
    source: "https://ndub.edu.bd/",
  },
  timu: {
    artist: "Times University, Bangladesh",
    license: "© the university's website",
    source: "https://timesuniversitybd.com/",
  },
  ratu: {
    artist: "R.T.M Al-Kabir Technical University",
    license: "© the university's website",
    source: "https://www.rtm-aktu.ac.bd/",
  },
  drmbust: {
    artist: "Dr. Momtaz Begum University of Science and Technology",
    license: "© the university's website",
    source: "https://must.ac.bd/",
  },
  butex: {
    artist: "Bangladesh University of Textiles",
    license: "© the university's website",
    source: "https://www.butex.edu.bd/",
  },
  kyau: {
    artist: "Khwaja Yunus Ali University",
    license: "© the university's website",
    source: "https://kyau.edu.bd/",
  },
  cenust: {
    artist: "Central University of Science and Technology",
    license: "© the university's website",
    source: "https://cust.edu.bd/",
  },
  iubat: {
    artist: "আদিব এহসান",
    license: "CC BY-SA 3.0",
    source: "https://commons.wikimedia.org/wiki/File:Auditorium_%26_student_arena,_IUBAT.jpg",
  },
  seu: {
    artist: "Md Joni Hossain",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Southeast_University_Building_Tejgaon_24.jpg",
  },
  gstu: {
    artist: "Alphaa Noman",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Academic_Building_of_Gopalganj_Science_and_Technology_University_with_University_Buses.jpg",
  },
  iau: {
    artist: "Mohaiminul Islam Fahad",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Islamic_Arabic_University_in_Dhaka,_Bangladesh.jpg",
  },
  varu: {
    artist: "MONIRUZZAMAN DIPU",
    license: "CC0",
    source: "https://commons.wikimedia.org/wiki/File:VARENDRA_UNIVERSITY-01.jpg",
  },
  buft: {
    artist: "Buftnews",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:BUFT-CAMPUS.jpg",
  },
  banu: {
    artist: "IqbalHossain",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Bandarban_University_02.jpg",
  },
  sub: {
    artist: "Ri7vi",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Stamford_University_Bangladesh_Campus_image_during_2017.jpg",
  },
  jstu: {
    artist: "MaxRTXBOSS888",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Administrative_building_picture.jpg",
  },
  naou: {
    artist: "Noble'Believer",
    license: "CC0",
    source: "https://commons.wikimedia.org/wiki/File:University_Academic_Building.jpg",
  },
  dcu: {
    artist: "Syedsadi387681",
    license: "CC BY 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Dhaka_Central_University_(Dhaka_College_Campus_Mosque).jpg",
  },
  ustc: {
    artist: "Jeesanul",
    license: "CC BY-SA 3.0",
    source: "https://commons.wikimedia.org/wiki/File:AC_Building_%26_Central_Library.jpg",
  },
  preu: {
    artist: "Iqsrb722",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Premier_university_campus_03.jpg",
  },
  uits: {
    artist: "Dearmahmud",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:UITS_Image3.jpg",
  },
  adust: {
    artist: "Mehediabedin",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Atish_Dipankar_University_of_Science_and_Technology.jpg",
  },
  uct: {
    artist: "Abdul Kaium Tito",
    license: "CC BY 4.0",
    source: "https://commons.wikimedia.org/wiki/File:UCTC_Library.jpg",
  },
  ucsu: {
    artist: "*angys*",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:UCSI_main_gate_Taman_Connaught_(231105).jpg",
  },
  cstu: {
    artist: "© Chandpur Science and Technology University",
    license: "cstu.ac.bd",
    source: "https://cstu.ac.bd/",
  },
  nu: {
    artist: "nu.ac.bd",
    license: "©",
    source: "https://www.nu.ac.bd/assets/images/slider_7.jpg",
  },
  bubt: {
    artist: "bubt.edu.bd",
    license: "©",
    source: "https://www.bubt.edu.bd/storage/pages/LoVIFkmvugxmECM0T1ZjNUMkXBD6zpIDkarlAzWC.jpg",
  },
  sylau: {
    artist: "sau.ac.bd",
    license: "©",
    source: "https://www.sau.ac.bd/uploads/hall/sau-hall-1-o.jpg",
  },
  uap: {
    artist: "cse.uap-bd.edu",
    license: "©",
    source: "https://cse.uap-bd.edu/media/gallery/gallery-image_PKkGY8t.jpg",
  },
  gub: {
    artist: "green.edu.bd",
    license: "©",
    source: "https://green.edu.bd/public/images/slider-main/Campus-Compile-GUB.png",
  },
  ou: {
    artist: "bou.org.bd",
    license: "©",
    source: "https://bou.org.bd/bou.jpg",
  },
  pstu: {
    artist: "static.where-e.com",
    license: "©",
    source: "https://static.where-e.com/Bangladesh/Barisal_Division/Patuakhali_District/Patuakhali-Science-Technology-University-Pstu_bef0ea5fde9a6ab05264c837f393ec24.jpg",
  },
  rstu: {
    artist: "files.dainikshiksha.com",
    license: "©",
    source: "https://files.dainikshiksha.com/165576/conversions/73dc8f1e-1f60-4c95-bbf8-371925993d97-medium.webp",
  },
  maru: {
    artist: "thefe-bd.sgp1.cdn.digitaloceanspaces.com",
    license: "©",
    source: "https://thefe-bd.sgp1.cdn.digitaloceanspaces.com/uploads/1640059219.jpg",
  },
  smu: {
    artist: "files.dainikshiksha.com",
    license: "©",
    source: "https://files.dainikshiksha.com/160835/conversions/Sylhet-Medical-University-medium.webp",
  },
  aau: {
    artist: "aaub.edu.bd",
    license: "©",
    source: "http://www.aaub.edu.bd/public/storage/upload/content/221107033940-2040BSMRAAU%20LMH%20corp.jpg",
  },
  hau: {
    artist: "hau.ac.bd",
    license: "©",
    source: "https://hau.ac.bd/frontend/wp-content/uploads/2022/06/agri-uni.jpg",
  },
  sstu: {
    artist: "files.dainikshiksha.com",
    license: "©",
    source: "https://files.dainikshiksha.com/172874/conversions/SSTU-medium.webp",
  },
  tu: {
    artist: "dscdn.daily-sun.com",
    license: "©",
    source: "https://dscdn.daily-sun.com/english/uploads/news_photos/2026/08/19/15--19-08-2026-ds-6a84979e98670.jpg",
  },
  lstu: {
    artist: "diplomabd.com",
    license: "©",
    source: "https://diplomabd.com/wp-content/uploads/2017/02/lakshmipur-e1693048777160.jpg",
  },
  pu: {
    artist: "pub.ac.bd",
    license: "©",
    source: "https://pub.ac.bd/wp-content/uploads/2022/10/PUB-Building.webp",
  },
  miu: {
    artist: "english.manarat.ac.bd",
    license: "©",
    source: "https://english.manarat.ac.bd/storage/slider/1633955493.jpg",
  },
  btu: {
    artist: "static.where-e.com",
    license: "©",
    source: "https://static.where-e.com/Bangladesh/Chittagong_Division/Chittagong_District/Bgc-Trust-University-Bangladesh-Bgctub_aa1453d93349e2dbff0bd0a633050b12.jpg",
  },
  siu: {
    artist: "siu.edu.bd",
    license: "©",
    source: "https://www.siu.edu.bd/siu/img/siu_campus.jpg",
  },
  stau: {
    artist: "admissionfair.tbsnews.net",
    license: "©",
    source: "https://admissionfair.tbsnews.net/wp-content/uploads/2025/02/State-University-of-Bangladesh-SUB.jpg",
  },
  punust: {
    artist: "prottoy.com.bd",
    license: "©",
    source: "https://www.prottoy.com.bd/universities/pundra-university.jpg",
  },
  suct: {
    artist: "static.where-e.com",
    license: "©",
    source: "https://static.where-e.com/Bangladesh/Dhaka_Division/Dhaka_District/Shanto-Mariam-University-Of-Creative-Technology_6291fe9ae2bfd10efbd6927bde6a446e.jpg",
  },
  metu: {
    artist: "metrouni.edu.bd",
    license: "©",
    source: "https://metrouni.edu.bd/uploads/2023/05/MU-Building-1024x606.jpg",
  },
  uu: {
    artist: "uttara.ac.bd",
    license: "©",
    source: "https://www.uttara.ac.bd/wp-content/uploads/2026/07/campus-scaled.webp",
  },
  pu2: {
    artist: "admissionfair.tbsnews.net",
    license: "©",
    source: "https://admissionfair.tbsnews.net/wp-content/uploads/2025/02/Presidency-University-PU.jpg",
  },
  pu3: {
    artist: "media.assettype.com",
    license: "©",
    source: "https://media.assettype.com/bdnews24-english/import/bdnews/import/bangla/imgAll/2025March/prime-asia-university-240225-01-1741029442.jpg",
  },
  islu: {
    artist: "static.where-e.com",
    license: "©",
    source: "https://static.where-e.com/Bangladesh/Dhaka_Division/Dhaka_District/Bangladesh-Islami-University_bf0f9e93eaa30142b416c2a020439ef0.jpg",
  },
  sonu: {
    artist: "su.edu.bd",
    license: "©",
    source: "https://su.edu.bd/assets/images/campuses/permanent/photo-02.webp",
  },
  fu: {
    artist: "feniuniversity.ac.bd",
    license: "©",
    source: "https://feniuniversity.ac.bd/public/storage/upload/slider/240608093049-7888FU%20CAMPUS.jpg",
  },
  fiu: {
    artist: "fiu.edu.bd",
    license: "©",
    source: "https://fiu.edu.bd/wp-content/uploads/fiu-campus-e1795240029539.jpeg",
  },
  baiust: {
    artist: "risingcumilla.com",
    license: "©",
    source: "https://risingcumilla.com/wp-content/uploads/2024/10/Rising-Cumilla.Com-Bangladesh-Army-International-University-of-Science-and-Technology-BAIUST.webp",
  },
  tuca: {
    artist: "tuca.edu.bd",
    license: "©",
    source: "https://tuca.edu.bd/wp-content/uploads/2024/05/Untitled-2-1024x683.webp",
  },
  zums: {
    artist: "old.thefinancialexpress.com.bd",
    license: "©",
    source: "https://old.thefinancialexpress.com.bd/uploads/1667733187.jpg",
  },
  kkbau: {
    artist: "files.dainikshiksha.com",
    license: "©",
    source: "https://files.dainikshiksha.com/155164/conversions/Khulna-Khan-Bahadur-Ahsanullah-University-1-medium.webp",
  },
  isu: {
    artist: "admissionfair.tbsnews.net",
    license: "©",
    source: "https://admissionfair.tbsnews.net/wp-content/uploads/2025/02/International-Standard-University-ISU-1.jpg",
  },
  teeu: {
    artist: "infosaathi.com",
    license: "©",
    source: "https://infosaathi.com/_astro/teesta-university-campus.D8CIvN55_1auREg.webp",
  },
  jazsstu: {
    artist: "jazsstu.ac",
    license: "©",
    source: "https://jazsstu.ac/campus/campus6.webp",
  },
  grau: {
    artist: "grameenu.ac",
    license: "©",
    source: "https://grameenu.ac/wp-content/uploads/2025/09/location-building-2.jpg",
  },
  ameu: {
    artist: "abuac.org",
    license: "©",
    source: "http://abuac.org/wp-content/uploads/2023/04/America-Bangladesh-University-Campus.jpg",
  },
};
