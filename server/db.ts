import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import pg from 'pg';
import { createClient } from '@supabase/supabase-js';
import { User, Case, Hearing, EmailLog, CourtDocument, CaseHistoryEvent } from '../src/types';

dotenv.config();

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

const supabaseUrl = process.env.SUPABASE_URL || 'https://yjutgidukcaknqmsoccg.supabase.co';
const supabaseKey = process.env.SUPABASE_KEY;

let pgPool: pg.Pool | null = null;
let activePgConnString: string | null = null;

function getPgPool(): pg.Pool | null {
  try {
    dotenv.config();
    const dbUrl = process.env.DATABASE_URL || 
      process.env.SUPABASE_DIRECT_URL || 
      (process.env.SUPABASE_KEY?.startsWith('postgres') ? process.env.SUPABASE_KEY : null) ||
      (process.env.SUPABASE_URL?.startsWith('postgres') ? process.env.SUPABASE_URL : null);

    if (!dbUrl) {
      if (pgPool) {
        pgPool.end().catch(() => {});
        pgPool = null;
      }
      activePgConnString = null;
      return null;
    }

    if (!pgPool || activePgConnString !== dbUrl) {
      pgPool = new pg.Pool({
        connectionString: dbUrl,
        ssl: { rejectUnauthorized: false },
        connectionTimeoutMillis: 5000
      });
      activePgConnString = dbUrl;
      console.log("Supabase PostgreSQL Direct Pool initialized successfully.");
    }
    return pgPool;
  } catch (err) {
    console.error("Failed to initialize PostgreSQL Direct Pool:", err);
    pgPool = null;
    return null;
  }
}

let supabase: any = null;
let activeKey: string | null = null;
let activeUrl: string | null = null;

function getSupabaseClient() {
  try {
    dotenv.config();
    const currentUrl = process.env.SUPABASE_URL || 'https://yjutgidukcaknqmsoccg.supabase.co';
    const currentKey = process.env.SUPABASE_KEY;

    if (!currentKey || currentKey.startsWith('postgres')) {
      supabase = null;
      activeKey = null;
      activeUrl = null;
      return null;
    }

    if (!supabase || activeKey !== currentKey || activeUrl !== currentUrl) {
      supabase = createClient(currentUrl, currentKey);
      activeKey = currentKey;
      activeUrl = currentUrl;
      console.log("Supabase Client initialized successfully for project:", currentUrl);
    }
    return supabase;
  } catch (err) {
    console.error("Failed to initialize Supabase client:", err);
    supabase = null;
    return null;
  }
}

// Preloaded mock database of the E-Court System
const PRELOADED_ECOURT_CASES: Case[] = [
  {
    id: "ec-partner-dlhc01",
    caseNumber: "RFA 456/2005",
    cnrNumber: "DLHC010001232024",
    regNo: "456/2005",
    filingNo: "1232/2024",
    registrationDate: "2005-06-30",
    decisionDate: "2017-10-10",
    judicialSection: "CIV",
    aiKeywords: ["contract breach", "interim injunction"],
    caseType: "RFA (Regular First Appeal)",
    actsAndSections: "Code of Civil Procedure, 1908 - Section 9",
    title: "ABC Private Limited vs. XYZ Corporation",
    petitioner: "ABC Private Limited",
    respondent: "XYZ Corporation",
    petitionersList: ["ABC Private Limited"],
    respondentsList: ["XYZ Corporation"],
    petitionerAdvocates: ["Adv. Rahul Sharma"],
    respondentAdvocates: ["Adv. V. K. Gupta"],
    court: "High Court of Delhi (Court Code: DLHC01)",
    state: "Delhi",
    district: "New Delhi",
    judge: "Justice A.K. Sharma",
    currentStatus: "PENDING - SPECIFIC PERFORMANCE OF CONTRACT MATTERS",
    category: "SPECIFIC PERFORMANCE OF CONTRACT MATTERS",
    lastUpdated: "2026-08-11T10:00:00.000Z",
    nextHearingDate: "2026-09-15",
    courtRoom: "Court Hall 5",
    filingDate: "2024-01-15",
    description: "Regular First Appeal regarding specific performance of contract and interim injunction. Judicial Section: CIV.",
    advocateName: "Adv. Rahul Sharma",
    documents: [],
    history: [
      {
        id: "h-dlhc-1",
        date: "2024-01-15T10:00:00.000Z",
        title: "Filing Registered in Delhi High Court",
        description: "Registered as RFA 456/2005 (CNR: DLHC010001232024). Judicial Section: CIV.",
        status: "PENDING",
        updatedBy: "DLHC01 Registry"
      }
    ],
    orders: [
      {
        id: "ord-dlhc-1",
        orderDate: "2024-02-10",
        orderNumber: "DLHC/RFA/2024/88",
        orderType: "Interim Order",
        title: "Interim Injunction Order",
        summary: "Notice issued to XYZ Corporation. Status quo ordered regarding contract execution.",
        pdfUrl: "#"
      }
    ]
  },
  {
    id: "ec-real-mhos",
    caseNumber: "Execution Application 57/2023",
    cnrNumber: "MHOS060012522023",
    regNo: "57/2023",
    filingNo: "755/2023",
    caseType: "Execution Application (Civil)",
    actsAndSections: "Code Of Civil Procedure - 21",
    title: "Shantabai Padmakar Kulkarni Died L. R.S Nandkumar Padmakar Kulkarni vs. The State Of Maharashtra Th. Collector Osmanabad",
    petitioner: "Shantabai Padmakar Kulkarni Died L. R.s Nandkumar Padmakar Kulkarni",
    respondent: "The State Of Maharashtra Th. Collector Osmanabad",
    petitionersList: [
      "Shantabai Padmakar Kulkarni Died L. R.s Nandkumar Padmakar Kulkarni",
      "Balaji Padmakar Kulkarni",
      "Dattatray Padmakar Kulkarni"
    ],
    respondentsList: [
      "The State Of Maharashtra Th. Collector Osmanabad",
      "The Executive Engineer, Latur"
    ],
    petitionerAdvocates: ["Ad. Birajdar D. M."],
    respondentAdvocates: [],
    court: "Civil Court Senior Division, Omerga, Dharashiv, Maharashtra",
    state: "Maharashtra",
    district: "Dharashiv",
    judge: "Civil Judge Senior Division Omerga",
    currentStatus: "Pending - Active Hearing",
    category: "Code Of Civil Procedure - 21",
    lastUpdated: "2026-08-01T10:00:00.000Z",
    nextHearingDate: "2026-08-28",
    courtRoom: "Main Court Hall",
    filingDate: "2023-04-10",
    description: "Execution Application (Civil) filed before Civil Court Senior Division, Omerga, Dharashiv under Code Of Civil Procedure - 21.",
    advocateName: "Ad. Birajdar D. M.",
    documents: [],
    history: [
      {
        id: "h-mhos-1",
        date: "2023-04-10T10:00:00.000Z",
        title: "Filing & Registration Completed",
        description: "Filing No: 755/2023 registered as Reg No: 57/2023 under Code Of Civil Procedure - 21.",
        status: "Registered",
        updatedBy: "Civil Court Omerga Registry"
      },
      {
        id: "h-mhos-2",
        date: "2024-02-15T10:00:00.000Z",
        title: "Notice Issued to Collector Osmanabad & Executive Engineer Latur",
        description: "Execution notice dispatched to respondents.",
        status: "Notice Issued",
        updatedBy: "Court Clerk"
      }
    ],
    orders: [
      {
        id: "ord-mhos-1",
        orderDate: "2023-11-20",
        orderNumber: "ORD/57/2023",
        orderType: "Interim Order",
        title: "Interim Execution Directive",
        summary: "Court issued notice to Respondent No 1 (Collector Osmanabad) & Respondent No 2 (Executive Engineer Latur) to submit compliance reports.",
        pdfUrl: "#"
      }
    ]
  },
  {
    id: "ec-1",
    caseNumber: "WP/42019/2024",
    cnrNumber: "MHMU010042012024",
    title: "Sharma Builders & Devs vs. State Land Revenue Authority",
    petitioner: "Sharma Builders & Developers Ltd. (rep. by Anil Sharma)",
    respondent: "State Land Revenue Authority & Municipal Comm.",
    companyName: "Sharma Builders & Developers Ltd.",
    court: "High Court of Judicature at Bombay",
    state: "Maharashtra",
    district: "Mumbai",
    judge: "Hon'ble Justice Rajnish Kumar",
    currentStatus: "Pending - Hearing Scheduled",
    category: "Real Estate & Land Acquisition",
    lastUpdated: "2026-07-10T10:00:00.000Z",
    nextHearingDate: "2026-07-20",
    courtRoom: "Court Hall 4",
    filingDate: "2024-03-12",
    description: "Petition challenging the arbitrary acquisition of parcel 104A without due compensation and questioning the authority's zoning classification override.",
    advocateName: "Advocate Pranav K.",
    documents: [
      {
        id: "doc-1",
        name: "Writ_Petition_Sharma_Signed.pdf",
        category: "Petition",
        uploadDate: "2024-03-12",
        size: "2.4 MB",
        description: "Initial writ petition challenging zoning laws.",
        attorneyName: "Advocate Pranav K."
      },
      {
        id: "doc-2",
        name: "Interim_Stay_Order_Notice.pdf",
        category: "Order",
        uploadDate: "2024-05-18",
        size: "1.1 MB",
        description: "Ad-interim stay order on land excavation activities.",
        attorneyName: "Court Registrar"
      }
    ],
    history: [
      {
        id: "h-1",
        date: "2024-03-12T11:00:00.000Z",
        title: "Case Lodged",
        description: "Writ petition successfully registered under category Real Estate.",
        status: "Filed",
        updatedBy: "Advocate Pranav K."
      },
      {
        id: "h-2",
        date: "2024-05-18T14:30:00.000Z",
        title: "Interim Stay Granted",
        description: "Court granted interim stay preventing land excavation until the next hearing.",
        status: "Interim Stay Active",
        updatedBy: "Court Registrar"
      }
    ]
  },
  {
    id: "ec-2",
    caseNumber: "CS/8812/2023",
    cnrNumber: "DLND010088122023",
    title: "Vedic Pharma Ltd vs. BioGene India Solutions",
    petitioner: "Vedic Pharma Limited",
    respondent: "BioGene India Solutions Private Limited",
    companyName: "Vedic Pharma Limited",
    court: "National Company Law Tribunal (NCLT New Delhi Bench)",
    state: "Delhi",
    district: "New Delhi",
    judge: "Dr. Mukul Shrivastava (Technical Member)",
    currentStatus: "Disposed - Settled",
    category: "Corporate & Intellectual Property",
    lastUpdated: "2025-11-05T16:00:00.000Z",
    nextHearingDate: undefined,
    courtRoom: undefined,
    filingDate: "2023-08-22",
    description: "Patent infringement lawsuit concerning the extraction formulation of Curcumin extract and breach of licensing agreement by the respondent.",
    advocateName: "Advocate Meera Sen",
    documents: [
      {
        id: "doc-3",
        name: "Patent_Infringement_Complaint.pdf",
        category: "Petition",
        uploadDate: "2023-08-22",
        size: "4.8 MB",
        description: "Lawsuit details and chemical analysis comparisons.",
        attorneyName: "Advocate Meera Sen"
      },
      {
        id: "doc-4",
        name: "Consent_Decree_and_Settlement_Terms.pdf",
        category: "Order",
        uploadDate: "2025-11-05",
        size: "1.5 MB",
        description: "Final settlement decree detailing mutual licensing terms.",
        attorneyName: "Hon'ble Tribunal Clerk"
      }
    ],
    history: [
      {
        id: "h-3",
        date: "2023-08-22T09:00:00.000Z",
        title: "Suit Filed",
        description: "Civil commercial suit filed for patent infringement.",
        status: "Registered",
        updatedBy: "Advocate Meera Sen"
      },
      {
        id: "h-4",
        date: "2025-11-05T15:00:00.000Z",
        title: "Disposed - Settled Out of Court",
        description: "Both parties presented mutual consent terms. Tribunal decreed in terms of settlement.",
        status: "Disposed",
        updatedBy: "Tribunal Officer"
      }
    ]
  },
  {
    id: "ec-3",
    caseNumber: "CA/2012/2025",
    cnrNumber: "KAUB010020122025",
    title: "Mehta Foods Industry vs. Assistant Commissioner of Income Tax",
    petitioner: "Mehta Foods Industry (partnership firm)",
    respondent: "Assistant Commissioner of Income Tax (Circle 3)",
    companyName: "Mehta Foods Industry",
    court: "Income Tax Appellate Tribunal (ITAT Bengaluru Bench)",
    state: "Karnataka",
    district: "Bengaluru Urban",
    judge: "Shri S. K. Mahapatra (Judicial Member)",
    currentStatus: "Pending - Awaiting Reply",
    category: "Taxation & Excise",
    lastUpdated: "2026-06-12T11:00:00.000Z",
    nextHearingDate: "2026-08-04",
    courtRoom: "Bench Hall A",
    filingDate: "2025-01-15",
    description: "Appeal against tax assessment order imposing a penalty under section 271(1)(c) for alleged concealment of business expenses in FY 2021-22.",
    advocateName: "Advocate Rajesh Chawla",
    documents: [
      {
        id: "doc-5",
        name: "Assessment_Appeal_Form35.pdf",
        category: "Petition",
        uploadDate: "2025-01-15",
        size: "3.2 MB",
        description: "ITAT appeal petition and supporting assessment papers.",
        attorneyName: "Advocate Rajesh Chawla"
      }
    ],
    history: [
      {
        id: "h-5",
        date: "2025-01-15T10:00:00.000Z",
        title: "Appeal Registered",
        description: "Tax appeal successfully filed before the ITAT Registry.",
        status: "Pending Allocation",
        updatedBy: "Advocate Rajesh Chawla"
      }
    ]
  },
  {
    id: "ec-4",
    caseNumber: "SC/1944/2025",
    cnrNumber: "DLND010019442025",
    title: "Karan Johar vs. State of Maharashtra & Ors.",
    petitioner: "Karan Johar",
    respondent: "State of Maharashtra and Environmental Protection Agency",
    companyName: "Dharma Productions / Johar Enterprises",
    court: "Supreme Court of India",
    state: "Delhi",
    district: "New Delhi",
    judge: "Chief Justice of India & Assoc. Justices",
    currentStatus: "Pending - Admission Stage",
    category: "Constitutional & Environment",
    lastUpdated: "2026-07-02T13:00:00.000Z",
    nextHearingDate: "2026-07-28",
    courtRoom: "Court No. 1 (CJI Bench)",
    filingDate: "2025-10-02",
    description: "Public Interest Litigation seeking immediate directions for standard waste processing systems across coastline industries.",
    advocateName: "Advocate Abhishek Singh",
    documents: [],
    history: [
      {
        id: "h-6",
        date: "2025-10-02T11:00:00.000Z",
        title: "Filing admitted",
        description: "Special Leave Petition successfully registered.",
        status: "Admitted",
        updatedBy: "SC Registry"
      }
    ]
  },
  {
    id: "ec-5",
    caseNumber: "CS/5592/2026",
    cnrNumber: "MHMU020055922026",
    title: "Aarav Kapoor vs. Priya Kapoor (Marital Separation)",
    petitioner: "Aarav Kapoor",
    respondent: "Priya Kapoor",
    court: "Family Court of Bandra",
    state: "Maharashtra",
    district: "Mumbai",
    judge: "Judge Smt. Vandana Phadke",
    currentStatus: "Pending - Counselling Phase",
    category: "Family & Matrimonial",
    lastUpdated: "2026-07-14T10:00:00.000Z",
    nextHearingDate: "2026-07-25",
    courtRoom: "Chamber Hall 2",
    filingDate: "2026-02-18",
    description: "Petition seeking decree of divorce under mutual terms and determination of child custody parameters.",
    advocateName: "Advocate Sandeep Patil",
    documents: [],
    history: [
      {
        id: "h-7",
        date: "2026-02-18T10:00:00.000Z",
        title: "Petition Filed",
        description: "Marital dispute registered in Bandra Family Court.",
        status: "Filed",
        updatedBy: "Advocate Sandeep Patil"
      }
    ]
  },
  {
    id: "ec-6",
    caseNumber: "OS/3104/2024",
    cnrNumber: "TNCH010031042024",
    title: "Apex Logistics India vs. Chennai Port Authority",
    petitioner: "Apex Logistics India Pvt. Ltd.",
    respondent: "Chennai Port Authority",
    companyName: "Apex Logistics India Pvt. Ltd.",
    court: "District Commercial Court Chennai",
    state: "Tamil Nadu",
    district: "Chennai",
    judge: "Judge R. Swaminathan",
    currentStatus: "Pending - Trial Stage",
    category: "Commercial & Contract Dispute",
    lastUpdated: "2026-06-20T09:30:00.000Z",
    nextHearingDate: "2026-08-15",
    courtRoom: "Court Hall 1",
    filingDate: "2024-06-10",
    description: "Recovery suit filed by logistics supplier against port operator for unpaid demurrage charges and terminal handling fees.",
    advocateName: "Advocate K. V. Raman",
    documents: [],
    history: [
      {
        id: "h-8",
        date: "2024-06-10T10:00:00.000Z",
        title: "Suit Registered",
        description: "Commercial recovery suit filed in Chennai District Court.",
        status: "Filed",
        updatedBy: "Advocate K. V. Raman"
      }
    ]
  },
  {
    id: "ec-7",
    caseNumber: "CC/4410/2025",
    cnrNumber: "GJA1010044102025",
    title: "Reliance Textile Corp vs. Gujarat Urja Vikas Nigam",
    petitioner: "Reliance Textile Corporation Ltd.",
    respondent: "Gujarat Urja Vikas Nigam Ltd.",
    companyName: "Reliance Textile Corporation Ltd.",
    court: "District Court Ahmedabad",
    state: "Gujarat",
    district: "Ahmedabad",
    judge: "Judge M. P. Patel",
    currentStatus: "Pending - Arguments Scheduled",
    category: "Commercial & Utility Dispute",
    lastUpdated: "2026-05-18T11:00:00.000Z",
    nextHearingDate: "2026-08-10",
    courtRoom: "Hall No. 3",
    filingDate: "2025-03-05",
    description: "Dispute regarding electricity tariff surcharge assessments imposed on industrial textile units in Ahmedabad district.",
    advocateName: "Advocate Jayesh Shah",
    documents: [],
    history: [
      {
        id: "h-9",
        date: "2025-03-05T10:00:00.000Z",
        title: "Petition Filed",
        description: "Commercial dispute petition registered in Ahmedabad District Court.",
        status: "Filed",
        updatedBy: "Advocate Jayesh Shah"
      }
    ]
  },
  {
    id: "ec-8",
    caseNumber: "WP/9082/2025",
    cnrNumber: "UPLU010090822025",
    title: "Lucknow Metro Contractors vs. State of Uttar Pradesh",
    petitioner: "Lucknow Metro Contractors Consortium",
    respondent: "State of Uttar Pradesh & Urban Dev. Dept.",
    companyName: "Lucknow Metro Contractors Consortium",
    court: "High Court of Judicature at Allahabad (Lucknow Bench)",
    state: "Uttar Pradesh",
    district: "Lucknow",
    judge: "Justice Arvind Kumar Mishra",
    currentStatus: "Pending - Orders Reserved",
    category: "Infrastructure & Government Tender",
    lastUpdated: "2026-07-01T10:00:00.000Z",
    nextHearingDate: "2026-08-22",
    courtRoom: "Court No. 12",
    filingDate: "2025-07-11",
    description: "Writ petition challenging tender cancellation notice issued for phase-2 metro corridor alignment.",
    advocateName: "Advocate S. N. Shukla",
    documents: [],
    history: [
      {
        id: "h-10",
        date: "2025-07-11T10:00:00.000Z",
        title: "Writ Filed",
        description: "Writ petition admitted under Article 226 in Lucknow bench.",
        status: "Admitted",
        updatedBy: "Advocate S. N. Shukla"
      }
    ]
  },
  {
    id: "ec-9",
    caseNumber: "CS/1042/2024",
    cnrNumber: "WBKO010010422024",
    title: "Kolkata Steel Works vs. Eastern Railways Authority",
    petitioner: "Kolkata Steel Works Pvt. Ltd.",
    respondent: "Eastern Railways Freight Division",
    companyName: "Kolkata Steel Works Pvt. Ltd.",
    court: "High Court at Calcutta",
    state: "West Bengal",
    district: "Kolkata",
    judge: "Justice Debangsu Basak",
    currentStatus: "Pending - Document Discovery",
    category: "Commercial & Transport Dispute",
    lastUpdated: "2026-06-28T14:00:00.000Z",
    nextHearingDate: "2026-08-18",
    courtRoom: "Court No. 18",
    filingDate: "2024-04-18",
    description: "Breach of contract suit concerning steel consignment freight delays and damaged shipment compensation.",
    advocateName: "Advocate Anirban Mukhopadhyay",
    documents: [],
    history: [
      {
        id: "h-11",
        date: "2024-04-18T10:00:00.000Z",
        title: "Suit Registered",
        description: "Commercial suit registered in Calcutta High Court.",
        status: "Filed",
        updatedBy: "Advocate Anirban Mukhopadhyay"
      }
    ]
  },
  {
    id: "ec-10",
    caseNumber: "CC/7720/2025",
    cnrNumber: "TSHY010077202025",
    title: "Cyber City Infra Tech vs. Telangana State Industrial Dev Corp",
    petitioner: "Cyber City Infra Tech Pvt. Ltd.",
    respondent: "Telangana State Industrial Infrastructure Corp (TSIIC)",
    companyName: "Cyber City Infra Tech Pvt. Ltd.",
    court: "District Court Hyderabad",
    state: "Telangana",
    district: "Hyderabad",
    judge: "Judge K. Srinivas Rao",
    currentStatus: "Pending - Hearing Scheduled",
    category: "Real Estate & Infrastructure",
    lastUpdated: "2026-07-08T09:00:00.000Z",
    nextHearingDate: "2026-08-08",
    courtRoom: "Court Hall 5",
    filingDate: "2025-05-12",
    description: "Petition challenging IT corridor plot land allotment revocation notice.",
    advocateName: "Advocate T. R. Reddy",
    documents: [],
    history: [
      {
        id: "h-12",
        date: "2025-05-12T10:00:00.000Z",
        title: "Petition Filed",
        description: "Petition filed in Hyderabad City Civil Court.",
        status: "Filed",
        updatedBy: "Advocate T. R. Reddy"
      }
    ]
  },
  {
    id: "ec-11",
    caseNumber: "WP/3301/2025",
    cnrNumber: "KLER010033012025",
    title: "Cochin Spices Exporters vs. Customs Commissionerate Ernakulam",
    petitioner: "Cochin Spices & Agro Exporters Ltd.",
    respondent: "Commissioner of Customs (Export Division)",
    companyName: "Cochin Spices & Agro Exporters Ltd.",
    court: "High Court of Kerala",
    state: "Kerala",
    district: "Ernakulam (Kochi)",
    judge: "Justice A. Muhamed Mustaque",
    currentStatus: "Pending - Interim Relief Granted",
    category: "Taxation & International Trade",
    lastUpdated: "2026-06-15T10:30:00.000Z",
    nextHearingDate: "2026-08-20",
    courtRoom: "Court Hall 3B",
    filingDate: "2025-02-20",
    description: "Writ petition challenging export tariff penalty levied on cardamom cargo shipments.",
    advocateName: "Advocate Joseph Kurian",
    documents: [],
    history: [
      {
        id: "h-13",
        date: "2025-02-20T10:00:00.000Z",
        title: "Writ Filed",
        description: "Writ registered in Kerala High Court Ernakulam bench.",
        status: "Admitted",
        updatedBy: "Advocate Joseph Kurian"
      }
    ]
  },
  {
    id: "ec-12",
    caseNumber: "OS/8802/2024",
    cnrNumber: "HRGR010088022024",
    title: "CyberPark Developers vs. Haryana Urban Development Authority",
    petitioner: "CyberPark Developers Pvt. Ltd.",
    respondent: "Haryana Shehri Vikas Pradhikaran (HSVP)",
    companyName: "CyberPark Developers Pvt. Ltd.",
    court: "District Commercial Court Gurugram",
    state: "Haryana",
    district: "Gurugram",
    judge: "Judge Sunita Sharma",
    currentStatus: "Pending - Evidence Phase",
    category: "Commercial & Land Acquisition",
    lastUpdated: "2026-07-05T12:00:00.000Z",
    nextHearingDate: "2026-08-12",
    courtRoom: "Court Hall 2",
    filingDate: "2024-08-14",
    description: "Suit for injunction and specific performance of commercial IT park masterplan approval in Cyber City Gurugram.",
    advocateName: "Advocate Vikramaditya Singh",
    documents: [],
    history: [
      {
        id: "h-14",
        date: "2024-08-14T10:00:00.000Z",
        title: "Commercial Suit Filed",
        description: "Suit registered in Gurugram District Commercial Court.",
        status: "Filed",
        updatedBy: "Advocate Vikramaditya Singh"
      }
    ]
  },
  {
    id: "ec-13",
    caseNumber: "CA/5102/2025",
    cnrNumber: "PBLU010051022025",
    title: "Punjab Agro Mills vs. Food Corporation of India",
    petitioner: "Punjab Agro Mills Cooperative",
    respondent: "Food Corporation of India (Punjab Region)",
    companyName: "Punjab Agro Mills Cooperative",
    court: "District Court Ludhiana",
    state: "Punjab",
    district: "Ludhiana",
    judge: "Judge Harpreet Kaur",
    currentStatus: "Pending - Arguments Scheduled",
    category: "Commercial & Procurement Dispute",
    lastUpdated: "2026-06-22T11:00:00.000Z",
    nextHearingDate: "2026-08-16",
    courtRoom: "Hall No. 4",
    filingDate: "2025-04-10",
    description: "Arbitration challenge regarding grain milling storage charges and moisture tolerance deductions.",
    advocateName: "Advocate Gurpreet Singh Dhillon",
    documents: [],
    history: [
      {
        id: "h-15",
        date: "2025-04-10T10:00:00.000Z",
        title: "Petition Filed",
        description: "Arbitration appeal registered in Ludhiana District Court.",
        status: "Filed",
        updatedBy: "Advocate Gurpreet Singh Dhillon"
      }
    ]
  },
  {
    id: "ec-14",
    caseNumber: "WP/6610/2025",
    cnrNumber: "RJJP010066102025",
    title: "Jaipur Solar Energy Corp vs. Rajasthan Rajya Vidyut Prasaran",
    petitioner: "Jaipur Solar Energy Corporation Ltd.",
    respondent: "Rajasthan Rajya Vidyut Prasaran Nigam Ltd (RVPN)",
    companyName: "Jaipur Solar Energy Corporation Ltd.",
    court: "High Court of Judicature for Rajasthan at Jaipur",
    state: "Rajasthan",
    district: "Jaipur",
    judge: "Justice Mahendar Kumar Goyal",
    currentStatus: "Pending - Reply Awaited",
    category: "Energy & Infrastructure",
    lastUpdated: "2026-07-02T10:00:00.000Z",
    nextHearingDate: "2026-08-25",
    courtRoom: "Court Hall 7",
    filingDate: "2025-06-01",
    description: "Writ petition challenging wheeling charges surcharge for solar park power transmission.",
    advocateName: "Advocate Rajeshwar Vyas",
    documents: [],
    history: [
      {
        id: "h-16",
        date: "2025-06-01T10:00:00.000Z",
        title: "Writ Filed",
        description: "Writ petition admitted in Jaipur bench.",
        status: "Admitted",
        updatedBy: "Advocate Rajeshwar Vyas"
      }
    ]
  },
  {
    id: "ec-15",
    caseNumber: "CS/2290/2025",
    cnrNumber: "BRPT010022902025",
    title: "Patna Infrastructure Dev vs. Bihar State Road Dev Corp",
    petitioner: "Patna Infrastructure Developers Pvt. Ltd.",
    respondent: "Bihar State Road Development Corporation Ltd.",
    companyName: "Patna Infrastructure Developers Pvt. Ltd.",
    court: "District Court Patna",
    state: "Bihar",
    district: "Patna",
    judge: "Judge Alok Kumar Pandey",
    currentStatus: "Pending - Preliminary Hearing",
    category: "Commercial & Civil Contract",
    lastUpdated: "2026-06-30T09:30:00.000Z",
    nextHearingDate: "2026-08-14",
    courtRoom: "Court Hall 1",
    filingDate: "2025-03-25",
    description: "Contractual payment dispute regarding Ganga Drive bypass bridge alignment civil works.",
    advocateName: "Advocate Rameshwar Prasad",
    documents: [],
    history: [
      {
        id: "h-17",
        date: "2025-03-25T10:00:00.000Z",
        title: "Suit Registered",
        description: "Civil recovery suit filed in Patna District Court.",
        status: "Filed",
        updatedBy: "Advocate Rameshwar Prasad"
      }
    ]
  },
  {
    id: "ec-16",
    caseNumber: "CS/4092/2025",
    cnrNumber: "MPIN010040922025",
    title: "Tata Motors Commercial vs. Indore Smart City Development Authority",
    petitioner: "Tata Motors Commercial Vehicles Ltd.",
    respondent: "Indore Smart City Development Corporation Ltd.",
    companyName: "Tata Motors Commercial Vehicles Ltd.",
    court: "District Commercial Court Indore",
    state: "Madhya Pradesh",
    district: "Indore",
    judge: "Judge R. K. Saxena",
    currentStatus: "Pending - Stay Active",
    category: "Commercial & Electric Transit",
    lastUpdated: "2026-07-04T11:00:00.000Z",
    nextHearingDate: "2026-08-19",
    courtRoom: "Court Hall 3",
    filingDate: "2025-05-18",
    description: "Commercial arbitration appeal regarding electric bus fleet supply contract and charging hub infrastructure subsidies.",
    advocateName: "Advocate Vivek Sharma",
    documents: [],
    history: [
      {
        id: "h-18",
        date: "2025-05-18T10:00:00.000Z",
        title: "Commercial Appeal Filed",
        description: "Appeal filed under Section 34 of Arbitration Act in Indore District Court.",
        status: "Admitted",
        updatedBy: "Advocate Vivek Sharma"
      }
    ]
  },
  {
    id: "ec-17",
    caseNumber: "WP/1108/2026",
    cnrNumber: "ODKH010011082026",
    title: "Infosys Technologies Ltd vs. Odisha State Electronics Development Corp",
    petitioner: "Infosys Technologies Limited",
    respondent: "Odisha Computer Application Centre & State Dev Corp",
    companyName: "Infosys Technologies Limited",
    court: "High Court of Orissa at Cuttack",
    state: "Odisha",
    district: "Khordha (Bhubaneswar)",
    judge: "Justice S. K. Panigrahi",
    currentStatus: "Pending - Under Review",
    category: "IT Infrastructure & Property Tax",
    lastUpdated: "2026-07-11T14:00:00.000Z",
    nextHearingDate: "2026-08-28",
    courtRoom: "Court Hall 9",
    filingDate: "2026-01-22",
    description: "Writ petition challenging municipal property tax assessment on Infocity SEZ campus in Bhubaneswar.",
    advocateName: "Advocate Soumya Ranjan Das",
    documents: [],
    history: [
      {
        id: "h-19",
        date: "2026-01-22T10:00:00.000Z",
        title: "Writ Petition Filed",
        description: "Writ petition admitted in Orissa High Court.",
        status: "Admitted",
        updatedBy: "Advocate Soumya Ranjan Das"
      }
    ]
  },
  {
    id: "ec-18",
    caseNumber: "WP/7740/2025",
    cnrNumber: "ASKM010077402025",
    title: "Assam Tea Plantations Association vs. Union of India & Ministry of Commerce",
    petitioner: "Assam Tea Plantations Association",
    respondent: "Union of India & Tea Board of India",
    companyName: "Assam Tea Plantations Association",
    court: "Gauhati High Court",
    state: "Assam",
    district: "Kamrup Metropolitan (Guwahati)",
    judge: "Justice Vijay Bishnoi",
    currentStatus: "Pending - Hearing Scheduled",
    category: "Agriculture & Export Regulatory",
    lastUpdated: "2026-06-25T10:00:00.000Z",
    nextHearingDate: "2026-08-21",
    courtRoom: "Court Hall 1",
    filingDate: "2025-06-14",
    description: "Challenge to revised tea export compliance norms and minimum support price directives.",
    advocateName: "Advocate Pranab Kumar Gogoi",
    documents: [],
    history: [
      {
        id: "h-20",
        date: "2025-06-14T10:00:00.000Z",
        title: "Petition Registered",
        description: "Registered in Gauhati High Court principal seat.",
        status: "Filed",
        updatedBy: "Advocate Pranab Kumar Gogoi"
      }
    ]
  },
  {
    id: "ec-19",
    caseNumber: "CS/3381/2025",
    cnrNumber: "CHCH010033812025",
    title: "DLF Cyber City Developers vs. UT Administration Chandigarh",
    petitioner: "DLF Cyber City Developers Pvt. Ltd.",
    respondent: "Chandigarh Housing Board & Estate Officer",
    companyName: "DLF Cyber City Developers Pvt. Ltd.",
    court: "District Court Chandigarh",
    state: "Chandigarh",
    district: "Chandigarh",
    judge: "Judge S. P. S. Lamba",
    currentStatus: "Pending - Counter Reply Awaited",
    category: "Real Estate & Commercial Lease",
    lastUpdated: "2026-07-09T09:30:00.000Z",
    nextHearingDate: "2026-08-17",
    courtRoom: "Hall 2A",
    filingDate: "2025-04-02",
    description: "Injunction suit regarding IT park commercial lease renewal premium calculations.",
    advocateName: "Advocate Karanjit Singh",
    documents: [],
    history: [
      {
        id: "h-21",
        date: "2025-04-02T10:00:00.000Z",
        title: "Suit Filed",
        description: "Commercial suit registered in Chandigarh District Court.",
        status: "Filed",
        updatedBy: "Advocate Karanjit Singh"
      }
    ]
  },
  {
    id: "ec-20",
    caseNumber: "CC/8801/2025",
    cnrNumber: "APVS010088012025",
    title: "Adani Ports & Special Economic Zone vs. Visakhapatnam Port Authority",
    petitioner: "Adani Ports & Special Economic Zone Ltd.",
    respondent: "Visakhapatnam Port Trust & Maritime Board",
    companyName: "Adani Ports & SEZ Ltd.",
    court: "District Commercial Court Visakhapatnam",
    state: "Andhra Pradesh",
    district: "Visakhapatnam",
    judge: "Judge B. V. N. Rao",
    currentStatus: "Pending - Evidence Phase",
    category: "Maritime & Infrastructure",
    lastUpdated: "2026-07-03T11:30:00.000Z",
    nextHearingDate: "2026-08-26",
    courtRoom: "Court Hall 4",
    filingDate: "2025-02-11",
    description: "Dispute over berth concession agreement terms and cargo handling royalty indexation.",
    advocateName: "Advocate N. Ramachandra Rao",
    documents: [],
    history: [
      {
        id: "h-22",
        date: "2025-02-11T10:00:00.000Z",
        title: "Commercial Suit Registered",
        description: "Registered in Visakhapatnam Commercial Court.",
        status: "Filed",
        updatedBy: "Advocate N. Ramachandra Rao"
      }
    ]
  }
];

interface DBStructure {
  users: User[];
  userPasswords: Record<string, string>; // userId -> password (stored securely or simple string)
  trackedCaseIds: Record<string, string[]>; // userId -> caseIds[]
  globalCases: Case[]; // E-Court database available for search
  hearings: Hearing[];
  emailLogs: EmailLog[];
}

class CaseDatabase {
  private data: DBStructure = {
    users: [],
    userPasswords: {},
    trackedCaseIds: {},
    globalCases: [...PRELOADED_ECOURT_CASES],
    hearings: [
      {
        id: "h-ec-1",
        caseId: "ec-1",
        caseTitle: "Sharma Builders & Devs vs. State Land Revenue Authority",
        title: "Interim Stay Review and Final Argument",
        date: "2026-07-20",
        time: "10:30 AM",
        courtRoom: "Court Hall 4",
        description: "Both parties to submit respective written arguments regarding parcel 104A planning approvals.",
        status: 'upcoming'
      },
      {
        id: "h-ec-3",
        caseId: "ec-3",
        caseTitle: "Mehta Foods Industry vs. Assistant Commissioner of Income Tax",
        title: "First Assessment Admissibility Appeal",
        date: "2026-08-04",
        time: "11:15 AM",
        courtRoom: "Bench Hall A",
        description: "Oral presentation of tax balance sheet and accounting receipts under penalty clause.",
        status: 'upcoming'
      },
      {
        id: "h-ec-4",
        caseId: "ec-4",
        caseTitle: "Karan Johar vs. State of Maharashtra & Ors.",
        title: "Constitutional Admission and Interim Notice",
        date: "2026-07-28",
        time: "10:30 AM",
        courtRoom: "Court No. 1 (CJI Bench)",
        description: "Review of the court-commissioned environment panel recommendations.",
        status: 'upcoming'
      },
      {
        id: "h-ec-5",
        caseId: "ec-5",
        caseTitle: "Aarav Kapoor vs. Priya Kapoor (Marital Separation)",
        title: "Second Session Counselling",
        date: "2026-07-25",
        time: "02:00 PM",
        courtRoom: "Chamber Hall 2",
        description: "Mutual counseling with assigned court mediator Smt. Shyla Roy.",
        status: 'upcoming'
      }
    ],
    emailLogs: []
  };

  private supabaseStatus: 'connected' | 'disconnected' | 'error' = 'disconnected';
  private supabaseError: string | null = null;

  constructor() {
    this.initDb();
  }

  public getSupabaseStatus() {
    const pool = getPgPool();
    const client = getSupabaseClient();
    const isConfigured = !!pool || !!client;
    const mode = pool ? 'direct_postgres' : client ? 'rest_api' : 'none';

    return {
      configured: isConfigured,
      mode,
      url: process.env.SUPABASE_URL || 'https://yjutgidukcaknqmsoccg.supabase.co',
      status: {
        status: !isConfigured ? 'disconnected' : this.supabaseStatus,
        error: !isConfigured ? 'Neither DATABASE_URL nor SUPABASE_KEY is set in environment secrets.' : this.supabaseError,
        url: process.env.SUPABASE_URL || 'https://yjutgidukcaknqmsoccg.supabase.co',
        mode
      }
    };
  }

  public async retrySupabaseSync() {
    const pool = getPgPool();
    if (pool) {
      this.supabaseStatus = 'connected';
      this.supabaseError = null;
      try {
        console.log("Retrying Supabase sync via Direct PostgreSQL pool...");
        await pool.query(`
          CREATE TABLE IF NOT EXISTS public.court_state (
            id TEXT PRIMARY KEY,
            data JSONB NOT NULL,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
          );
        `);

        const res = await pool.query(`SELECT data FROM public.court_state WHERE id = 'current' LIMIT 1;`);
        if (res.rows.length === 0) {
          console.log("No data row found in Direct Postgres. Auto-seeding initial state...");
          await this.saveToSupabase();
        } else if (res.rows[0]?.data) {
          this.data = typeof res.rows[0].data === 'string' ? JSON.parse(res.rows[0].data) : res.rows[0].data;
          this.saveLocally();
          console.log("Direct PostgreSQL manual sync completed successfully!");
        }
        this.supabaseStatus = 'connected';
        this.supabaseError = null;
      } catch (e: any) {
        console.error("Manual Direct PostgreSQL sync retry failed:", e);
        this.supabaseStatus = 'error';
        this.supabaseError = e?.message || String(e);
      }
      return this.getSupabaseStatus();
    }

    const client = getSupabaseClient();
    if (!client) {
      this.supabaseStatus = 'disconnected';
      this.supabaseError = 'Supabase credentials (DATABASE_URL or SUPABASE_KEY) are not configured in your environment.';
      return this.getSupabaseStatus();
    }

    this.supabaseStatus = 'connected';
    this.supabaseError = null;
    try {
      console.log("Retrying Supabase REST sync manually...");
      const fetchPromise = client
        .from('court_state')
        .select('data')
        .eq('id', 'current')
        .single();
      
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Supabase request timed out after 6 seconds. Check network or API key.')), 6000)
      );

      const { data: row, error }: any = await Promise.race([fetchPromise, timeoutPromise]);

      if (error) {
        if (error.code === 'PGRST116') {
          console.log("Supabase record not found. Force seeding current local data...");
          await this.saveToSupabase();
        } else {
          throw error;
        }
      } else if (row && row.data) {
        this.data = row.data;
        this.saveLocally();
        console.log("Supabase manual sync fetch completed successfully!");
      }
      this.supabaseStatus = 'connected';
      this.supabaseError = null;
    } catch (e: any) {
      console.error("Manual Supabase sync retry failed:", e);
      this.supabaseStatus = 'error';
      this.supabaseError = e?.message || String(e);
    }
    return this.getSupabaseStatus();
  }

  private async initDb() {
    // 1. Boot immediately from local cached file first
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }

      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(fileContent);
        this.data = {
          ...this.data,
          ...parsed,
          globalCases: parsed.globalCases && parsed.globalCases.length > 0 ? parsed.globalCases : [...PRELOADED_ECOURT_CASES]
        };
      } else {
        this.createMockUsers();
        this.saveLocally();
      }
    } catch (e) {
      console.warn("Could not read local DB, running on fallback in-memory state.", e);
      this.createMockUsers();
    }

    // 2. Load from Supabase via Direct PostgreSQL or REST Client
    const pool = getPgPool();
    if (pool) {
      this.supabaseStatus = 'connected';
      try {
        await pool.query(`
          CREATE TABLE IF NOT EXISTS public.court_state (
            id TEXT PRIMARY KEY,
            data JSONB NOT NULL,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
          );
        `);

        const res = await pool.query(`SELECT data FROM public.court_state WHERE id = 'current' LIMIT 1;`);
        if (res.rows.length === 0) {
          console.log("No data row found in Supabase Direct Postgres. Auto-seeding initial database...");
          await this.saveToSupabase();
        } else if (res.rows[0]?.data) {
          console.log("Successfully fetched legal database state via Supabase Direct PostgreSQL!");
          this.data = typeof res.rows[0].data === 'string' ? JSON.parse(res.rows[0].data) : res.rows[0].data;
          this.supabaseStatus = 'connected';
          this.supabaseError = null;
          this.saveLocally();
        }
      } catch (e: any) {
        console.warn("Supabase Direct PostgreSQL fetch error:", e?.message || e);
        this.supabaseStatus = 'error';
        this.supabaseError = e?.message || String(e);
      }
      return;
    }

    const client = getSupabaseClient();
    if (client) {
      this.supabaseStatus = 'connected';
      try {
        const fetchPromise = client
          .from('court_state')
          .select('data')
          .eq('id', 'current')
          .single();

        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Supabase cloud fetch timed out')), 5000)
        );

        const { data: row, error }: any = await Promise.race([fetchPromise, timeoutPromise]);

        if (error) {
          if (error.code === 'PGRST116') {
            console.log("No data row found in Supabase 'court_state' table yet. Saving initial database...");
            await this.saveToSupabase();
          } else {
            console.warn("Could not load from Supabase 'court_state' table (possibly not created yet). Fallback active:", error.message);
            this.supabaseStatus = 'error';
            this.supabaseError = error.message;
          }
        } else if (row && row.data) {
          console.log("Successfully fetched and synced legal database state from Supabase Cloud!");
          this.data = row.data;
          this.supabaseStatus = 'connected';
          this.supabaseError = null;
          this.saveLocally();
        }
      } catch (e: any) {
        console.warn("Supabase cloud sync background fetch notice:", e?.message || e);
        this.supabaseStatus = 'error';
        this.supabaseError = e?.message || String(e);
      }
    } else {
      console.log("Neither DATABASE_URL nor SUPABASE_KEY is configured. Falling back to local db.json storage.");
      this.supabaseStatus = 'disconnected';
    }
  }

  private createMockUsers() {
    // Standard Attorney
    const attId = "attorney-1";
    this.data.users.push({
      id: attId,
      email: "attorney@court.com",
      name: "Advocate Pranav K.",
      role: 'attorney',
      phone: "+91 98765 43210",
      profession: "Senior Legal Counsel",
      address: "Chamber 405, High Court Block, New Delhi",
      firmName: "A. Consultancy & Partners"
    });
    this.data.userPasswords[attId] = "password123";
    this.data.trackedCaseIds[attId] = ["ec-1", "ec-3"];

    // Standard Client
    const clientId = "client-1";
    this.data.users.push({
      id: clientId,
      email: "client@gmail.com",
      name: "Anil Sharma (Sharma Builders)",
      role: 'client',
      phone: "+91 91234 56789",
      profession: "Real Estate Developer",
      address: "102 Sharma Towers, MG Road, Mumbai"
    });
    this.data.userPasswords[clientId] = "password123";
    this.data.trackedCaseIds[clientId] = ["ec-1"];
  }

  private saveLocally() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error("Error writing to local DB", e);
    }
  }

  private async saveToSupabase() {
    const pool = getPgPool();
    if (pool) {
      try {
        await pool.query(`
          CREATE TABLE IF NOT EXISTS public.court_state (
            id TEXT PRIMARY KEY,
            data JSONB NOT NULL,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
          );
        `);

        await pool.query(
          `INSERT INTO public.court_state (id, data, updated_at) 
           VALUES ('current', $1, NOW()) 
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW();`,
          [JSON.stringify(this.data)]
        );

        this.supabaseStatus = 'connected';
        this.supabaseError = null;
        console.log("Successfully saved database to Supabase via Direct PostgreSQL Connection!");
        return;
      } catch (e: any) {
        console.warn("Direct PostgreSQL save notice:", e?.message || e);
        this.supabaseStatus = 'error';
        this.supabaseError = e?.message || String(e);
        return;
      }
    }

    const client = getSupabaseClient();
    if (!client) return;
    try {
      const { error } = await client
        .from('court_state')
        .upsert({ id: 'current', data: this.data, updated_at: new Date().toISOString() });
      if (error) {
        console.warn("Supabase Sync Notice (RLS policy may be active):", error.message);
        this.supabaseStatus = 'error';
        this.supabaseError = error.message;
      } else {
        this.supabaseStatus = 'connected';
        this.supabaseError = null;
        console.log("Successfully saved database to Supabase 'court_state' table.");
      }
    } catch (e: any) {
      console.warn("Supabase Sync Notice:", e?.message || e);
      this.supabaseStatus = 'error';
      this.supabaseError = e?.message || String(e);
    }
  }

  private save() {
    this.saveLocally();
    const pool = getPgPool();
    const client = getSupabaseClient();
    if (pool || client) {
      this.saveToSupabase().catch(err => {
        console.warn("Async save to Supabase notice:", err?.message || err);
      });
    }
  }

  // --- API Methods ---

  getUsers(): User[] {
    return this.data.users;
  }

  getUserByEmail(email: string): User | undefined {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  getPasswordForUser(userId: string): string | undefined {
    return this.data.userPasswords[userId];
  }

  createUser(user: User, passwordStr: string): User {
    this.data.users.push(user);
    this.data.userPasswords[user.id] = passwordStr;
    this.data.trackedCaseIds[user.id] = [];
    this.save();
    return user;
  }

  // Tracking cases
  getTrackedCaseIds(userId: string): string[] {
    return this.data.trackedCaseIds[userId] || [];
  }

  trackCase(userId: string, caseId: string) {
    if (!this.data.trackedCaseIds[userId]) {
      this.data.trackedCaseIds[userId] = [];
    }
    if (!this.data.trackedCaseIds[userId].includes(caseId)) {
      this.data.trackedCaseIds[userId].push(caseId);
      this.save();
    }
  }

  untrackCase(userId: string, caseId: string) {
    if (this.data.trackedCaseIds[userId]) {
      this.data.trackedCaseIds[userId] = this.data.trackedCaseIds[userId].filter(id => id !== caseId);
      this.save();
    }
  }

  getTrackingUsersForCase(caseId: string): User[] {
    return this.data.users.filter(u => {
      const tracked = this.getTrackedCaseIds(u.id);
      return tracked.includes(caseId);
    });
  }

  // Cases Management
  getGlobalCases(): Case[] {
    return this.data.globalCases;
  }

  getCaseById(id: string): Case | undefined {
    return this.data.globalCases.find(c => c.id === id);
  }

  addGlobalCase(c: Case) {
    this.data.globalCases.push(c);
    this.save();
  }

  updateCase(updatedCase: Case) {
    const idx = this.data.globalCases.findIndex(c => c.id === updatedCase.id);
    if (idx !== -1) {
      this.data.globalCases[idx] = updatedCase;
      this.save();
    }
  }

  // Hearings Management
  getHearings(): Hearing[] {
    return this.data.hearings;
  }

  addHearing(hearing: Hearing) {
    this.data.hearings.push(hearing);
    this.save();
  }

  updateHearing(updatedHearing: Hearing) {
    const idx = this.data.hearings.findIndex(h => h.id === updatedHearing.id);
    if (idx !== -1) {
      this.data.hearings[idx] = updatedHearing;
      this.save();
    }
  }

  // Email logs
  getEmailLogs(): EmailLog[] {
    return this.data.emailLogs;
  }

  addEmailLog(log: EmailLog) {
    this.data.emailLogs.unshift(log); // newest first
    this.save();
  }
}

export const db = new CaseDatabase();
