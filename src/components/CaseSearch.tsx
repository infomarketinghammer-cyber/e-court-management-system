/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Case } from '../types';
import { Search, Loader2, Plus, Check, FileText, Building, Landmark, AlertCircle, MapPin, Key, Filter, UserCheck, ShieldCheck, X, Sparkles, RefreshCw } from 'lucide-react';

interface CaseSearchProps {
  userId: string;
  onCaseAdded: () => void;
  trackedCaseIds: string[];
}

// Complete Database of All 28 Indian States & 8 Union Territories with District level court jurisdictions
const ALL_INDIAN_STATES_AND_DISTRICTS: Record<string, string[]> = {
  // STATES
  "Andhra Pradesh": ["Ananthapuramu", "Anakapalli", "Annamayya", "Bapatla", "Chittoor", "East Godavari", "Eluru", "Guntur", "Kakinada", "Konaseema", "Krishna", "Kurnool", "Nandyal", "NTR (Vijayawada)", "Palnadu", "Parvathipuram Manyam", "Prakasam", "Sri Potti Sriramulu Nellore", "Sri Sathya Sai", "Srikakulam", "Tirupati", "Visakhapatnam", "Vizianagaram", "West Godavari", "YSR Kadapa"],
  "Arunachal Pradesh": ["Anjaw", "Changlang", "Dibang Valley", "East Kameng", "East Siang", "Itanagar Capital Complex", "Kamle", "Kra Daadi", "Kurung Kumey", "Lepa Rada", "Lohit", "Longding", "Lower Dibang Valley", "Lower Subansiri (Ziro)", "Namsai", "Pakke Kessang", "Papum Pare", "Shi Yomi", "Siang", "Tawang", "Tirap", "Upper Siang", "Upper Subansiri", "West Kameng", "West Siang"],
  "Assam": ["Baksa", "Barpeta", "Biswanath", "Bongaigaon", "Cachar (Silchar)", "Charaideo", "Chirang", "Darrang", "Dhemaji", "Dhubri", "Dibrugarh", "Dima Hasao", "Goalpara", "Golaghat", "Hailakandi", "Hojai", "Jorhat", "Kamrup Metropolitan (Guwahati)", "Kamrup Rural", "Karbi Anglong", "Karimganj", "Kokrajhar", "Lakhimpur", "Majuli", "Morigaon", "Nagaon", "Nalbari", "Sivasagar", "Sonitpur (Tezpur)", "South Salmara-Mankachar", "Tinsukia", "Udalguri", "West Karbi Anglong"],
  "Bihar": ["Araria", "Arwal", "Aurangabad", "Banka", "Begusarai", "Bhagalpur", "Bhojpur (Ara)", "Buxar", "Darbhanga", "East Champaran (Motihari)", "Gaya", "Gopalganj", "Jamui", "Jehanabad", "Kaimur (Bhabua)", "Katihar", "Khagaria", "Kishanganj", "Lakhisarai", "Madhepura", "Madhubani", "Munger", "Muzaffarpur", "Nalanda (Bihar Sharif)", "Nawada", "Patna", "Purnia", "Rohtas (Sasaram)", "Saharsa", "Samastipur", "Saran (Chhapra)", "Sheikhpura", "Sheohar", "Sitamarhi", "Siwan", "Supaul", "Vaishali (Hajipur)", "West Champaran (Bettiah)"],
  "Chhattisgarh": ["Balod", "Baloda Bazar", "Balrampur", "Bastar (Jagdalpur)", "Bemetara", "Bijapur", "Bilaspur", "Dantewada", "Dhamtari", "Durg (Bhilai)", "Gariaband", "Gaurela-Pendra-Marwahi", "Janjgir-Champa", "Jashpur", "Kabirdham (Kawardha)", "Kanker", "Khairagarh-Chhuikhadan-Gandai", "Kondagaon", "Korba", "Koriya", "Mahasamund", "Manendragarh-Chirmiri-Bharatpur", "Mohla-Manpur-Ambagarh Chowki", "Mungeli", "Narayanpur", "Raigarh", "Raipur", "Rajnandgaon", "Sukma", "Surajpur", "Surguja (Ambikapur)"],
  "Goa": ["North Goa (Panaji)", "South Goa (Margao)"],
  "Gujarat": ["Ahmedabad", "Amreli", "Anand", "Aravalli", "Banaskantha", "Bharuch", "Bhavnagar", "Botad", "Chhota Udaipur", "Dahod", "Dang", "Devbhumi Dwarka", "Gandhinagar", "Gir Somnath", "Jamnagar", "Junagadh", "Kheda (Nadiad)", "Kutch (Bhuj)", "Mahisagar", "Mehsana", "Morbi", "Narmada", "Navsari", "Panchmahal", "Patan", "Porbandar", "Rajkot", "Sabarkantha", "Surat", "Surendranagar", "Tapi", "Vadodara", "Valsad"],
  "Haryana": ["Ambala", "Bhiwani", "Charkhi Dadri", "Faridabad", "Fatehabad", "Gurugram", "Hisar", "Jhajjar", "Jind", "Kaithal", "Karnal", "Kurukshetra", "Mahendragarh", "Nuh", "Palwal", "Panchkula", "Panipat", "Rewari", "Rohtak", "Sirsa", "Sonipat", "Yamunanagar"],
  "Himachal Pradesh": ["Bilaspur", "Chamba", "Hamirpur", "Kangra (Dharamshala)", "Kinnaur", "Kullu", "Lahaul and Spiti", "Mandi", "Shimla", "Sirmaur", "Solan", "Una"],
  "Jharkhand": ["Bokaro", "Chatra", "Deoghar", "Dhanbad", "Dumka", "East Singhbhum (Jamshedpur)", "Garhwa", "Giridih", "Godda", "Gumla", "Hazaribagh", "Jamtara", "Khunti", "Koderma", "Latehar", "Lohardaga", "Pakur", "Palamu", "Ramgarh", "Ranchi", "Sahebganj", "Saraikela Kharsawan", "Simdega", "West Singhbhum (Chaibasa)"],
  "Karnataka": ["Bagalkote", "Ballari", "Belagavi", "Bengaluru Rural", "Bengaluru Urban", "Bidar", "Chamarajanagara", "Chikkaballapura", "Chikkamagaluru", "Chitradurga", "Dakshina Kannada (Mangaluru)", "Davanagere", "Dharwad (Hubballi)", "Gadag", "Hassan", "Haveri", "Kalaburagi", "Kodagu", "Kolar", "Koppal", "Mandya", "Mysuru", "Raichur", "Ramanagara", "Shivamogga", "Tumakuru", "Udupi", "Uttara Kannada (Karwar)", "Vijayanagara", "Vijayapura", "Yadgir"],
  "Kerala": ["Alappuzha", "Ernakulam (Kochi)", "Idukki", "Kannur", "Kasaragod", "Kollam", "Kottayam", "Kozhikode", "Malappuram", "Palakkad", "Pathanamthitta", "Thiruvananthapuram", "Thrissur", "Wayanad"],
  "Madhya Pradesh": ["Agar Malwa", "Alirajpur", "Anuppur", "Ashoknagar", "Balaghat", "Barwani", "Betul", "Bhind", "Bhopal", "Burhanpur", "Chhatarpur", "Chhindwara", "Damoh", "Datia", "Dewas", "Dhar", "Dindori", "Guna", "Gwalior", "Harda", "Hoshangabad (Narmadapuram)", "Indore", "Jabalpur", "Jhabua", "Katni", "Khandwa", "Khargone", "Mandla", "Mandsaur", "Morena", "Narsinghpur", "Neemuch", "Niwari", "Panna", "Raisen", "Rajgarh", "Ratlam", "Rewa", "Sagar", "Satna", "Sehore", "Seoni", "Shahdol", "Shajapur", "Sheopur", "Shivpuri", "Sidhi", "Singrauli", "Tikamgarh", "Ujjain", "Umaria", "Vidisha"],
  "Maharashtra": ["Ahmednagar (Ahilyanagar)", "Akola", "Amravati", "Chhatrapati Sambhajinagar (Aurangabad)", "Beed", "Bhandara", "Buldhana", "Chandrapur", "Dhule", "Gadchiroli", "Gondia", "Hingoli", "Jalgaon", "Jalna", "Kolhapur", "Latur", "Mumbai City", "Mumbai Suburban", "Nagpur", "Nanded", "Nandurbar", "Nashik", "Dharashiv (Osmanabad)", "Palghar", "Parbhani", "Pune", "Raigad", "Ratnagiri", "Sangli", "Satara", "Sindhudurg", "Solapur", "Thane", "Wardha", "Washim", "Yavatmal"],
  "Manipur": ["Bishnupur", "Chandel", "Churachandpur", "Imphal East", "Imphal West", "Jiribam", "Kakching", "Kamjong", "Kangpokpi", "Noney", "Pherzawl", "Senapati", "Tamenglong", "Tengnoupal", "Thoubal", "Ukhrul"],
  "Meghalaya": ["East Garo Hills", "East Jaintia Hills", "East Khasi Hills (Shillong)", "Eastern West Khasi Hills", "North Garo Hills", "Ri-Bhoi", "South Garo Hills", "South West Garo Hills", "South West Khasi Hills", "West Garo Hills (Tura)", "West Jaintia Hills (Jowai)", "West Khasi Hills"],
  "Mizoram": ["Aizawl", "Champhai", "Hnahthial", "Khawzawl", "Kolasib", "Lawngtlai", "Lunglei", "Mamit", "Saitual", "Siaha", "Serchhip"],
  "Nagaland": ["Chümoukedima", "Dimapur", "Kiphire", "Kohima", "Longleng", "Mokokchung", "Mon", "Niuland", "Noklak", "Peren", "Phek", "Shamator", "Tseminyu", "Tuensang", "Wokha", "Zunheboto"],
  "Odisha": ["Angul", "Balangir", "Balasore", "Bargarh", "Bhadrak", "Boudh", "Cuttack", "Deogarh", "Dhenkanal", "Gajapati", "Ganjam (Berhampur)", "Jagatsinghpur", "Jajpur", "Jharsuguda", "Kalahandi", "Kandhamal", "Kendrapara", "Kendujhar (Keonjhar)", "Khordha (Bhubaneswar)", "Koraput", "Malkangiri", "Mayurbhanj", "Nabarangpur", "Nayagarh", "Nuapada", "Puri", "Rayagada", "Sambalpur", "Subarnapur", "Sundargarh (Rourkela)"],
  "Punjab": ["Amritsar", "Barnala", "Bathinda", "Faridkot", "Fatehgarh Sahib", "Fazilka", "Firozpur", "Gurdaspur", "Hoshiarpur", "Jalandhar", "Kapurthala", "Ludhiana", "Malerkotla", "Mansa", "Moga", "Pathankot", "Patiala", "Rupnagar (Ropar)", "Sahibzada Ajit Singh Nagar (Mohali)", "Sangrur", "Shaheed Bhagat Singh Nagar (Nawanshahr)", "Sri Muktsar Sahib", "Tarn Taran"],
  "Rajasthan": ["Ajmer", "Alwar", "Anupgarh", "Balotra", "Banswara", "Baran", "Barmer", "Beawar", "Bharatpur", "Bhilwara", "Bikaner", "Bundi", "Chittorgarh", "Churu", "Dausa", "Deeg", "Dholpur", "Didwana-Kuchaman", "Dudu", "Dungarpur", "Gangapur City", "Hanumangarh", "Jaipur City", "Jaipur Rural", "Jaisalmer", "Jalore", "Jhalawar", "Jhunjhunu", "Jodhpur City", "Jodhpur Rural", "Karauli", "Kekri", "Khairthal-Tijara", "Kota", "Kotputli-Behror", "Nagaur", "Neem Ka Thana", "Pali", "Phalodi", "Pratapgarh", "Rajsamand", "Salumbar", "Sanchi", "Sawai Madhopur", "Shahpura", "Sikar", "Sirohi", "Sri Ganganagar", "Tonk", "Udaipur"],
  "Sikkim": ["Gangtok (East Sikkim)", "Mangan (North Sikkim)", "Namchi (South Sikkim)", "Pakyong", "Soreng", "Gyalshing (West Sikkim)"],
  "Tamil Nadu": ["Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri", "Dindigul", "Erode", "Kallakurichi", "Kanchipuram", "Kanyakumari (Nagercoil)", "Karur", "Krishnagiri", "Madurai", "Mayiladuthurai", "Nagapattinam", "Namakkal", "Nilgiris (Udhagamandalam)", "Perambalur", "Pudukkottai", "Ramanathapuram", "Ranipet", "Salem", "Sivaganga", "Tenkasi", "Thanjavur", "Theni", "Thoothukudi (Tuticorin)", "Tiruchirappalli", "Tirunelveli", "Tirupathur", "Tiruppur", "Tiruvallur", "Tiruvannamalai", "Tiruvarur", "Vellore", "Viluppuram", "Virudhunagar"],
  "Telangana": ["Adilabad", "Bhadradri Kothagudem", "Hanamkonda", "Hyderabad", "Jagtial", "Jangaon", "Jayashankar Bhupalpally", "Jogulamba Gadwal", "Kamareddy", "Karimnagar", "Khammam", "Kumuram Bheem Asifabad", "Mahabubabad", "Mahabubnagar", "Mancherial", "Medak", "Medchal-Malkajgiri", "Mulugu", "Nagarkurnool", "Nalgonda", "Narayanpet", "Nirmal", "Nizamabad", "Peddapalli", "Rajanna Sircilla", "Rangareddy", "Sangareddy", "Siddipet", "Suryapet", "Vikarabad", "Wanaparthy", "Warangal", "Yadadri Bhuvanagiri"],
  "Tripura": ["Dhalai", "Gomati (Udaipur)", "Khowai", "North Tripura", "Sepahijala", "South Tripura", "Unakoti", "West Tripura (Agartala)"],
  "Uttar Pradesh": ["Agra", "Aligarh", "Ambedkar Nagar", "Amethi", "Amroha", "Auraiya", "Ayodhya (Faizabad)", "Azamgarh", "Baghpat", "Bahraich", "Ballia", "Balrampur", "Banda", "Barabanki", "Bareilly", "Basti", "Bhadohi", "Bijnor", "Budaun", "Bulandshahr", "Chandauli", "Chitrakoot", "Deoria", "Etah", "Etawah", "Farrukhabad", "Fatehpur", "Firozabad", "Gautam Buddha Nagar (Noida)", "Ghaziabad", "Ghazipur", "Gonda", "Gorakhpur", "Hamirpur", "Hapur", "Hardoi", "Hathras", "Jalaun", "Jaunpur", "Jhansi", "Kannauj", "Kanpur Dehat", "Kanpur Nagar", "Kasganj", "Kaushambi", "Kheri (Lakhimpur)", "Kushinagar", "Lalitpur", "Lucknow", "Maharajganj", "Mahoba", "Mainpuri", "Mathura", "Mau", "Meerut", "Mirzapur", "Moradabad", "Muzaffarnagar", "Pilibhit", "Pratapgarh", "Prayagraj (Allahabad)", "Raebareli", "Rampur", "Saharanpur", "Sambhal", "Sant Kabir Nagar", "Shahjahanpur", "Shamli", "Shravasti", "Siddharthnagar", "Sitapur", "Sonbhadra", "Sultanpur", "Unnao", "Varanasi"],
  "Uttarakhand": ["Almora", "Bageshwar", "Chamoli", "Champawat", "Dehradun", "Haridwar", "Nainital", "Pauri Garhwal", "Pithoragarh", "Rudraprayag", "Tehri Garhwal", "Udham Singh Nagar", "Uttarkashi"],
  "West Bengal": ["Alipurduar", "Bankura", "Birbhum", "Cooch Behar", "Dakshin Dinajpur", "Darjeeling", "Hooghly", "Howrah", "Jalpaiguri", "Jhargram", "Kalimpong", "Kolkata", "Malda", "Murshidabad", "Nadia", "North 24 Parganas", "Paschim Bardhaman", "Paschim Medinipur", "Purba Bardhaman", "Purba Medinipur", "Purulia", "South 24 Parganas", "Uttar Dinajpur"],

  // UNION TERRITORIES
  "Andaman and Nicobar Islands": ["Nicobar", "North and Middle Andaman", "South Andaman (Port Blair)"],
  "Chandigarh": ["Chandigarh"],
  "Dadra and Nagar Haveli and Daman and Diu": ["Dadra and Nagar Haveli (Silvassa)", "Daman", "Diu"],
  "Delhi (NCT)": ["Central Delhi", "East Delhi", "New Delhi", "North Delhi", "North East Delhi", "North West Delhi", "Shahdara", "South Delhi", "South East Delhi", "South West Delhi", "West Delhi"],
  "Jammu and Kashmir": ["Anantnag", "Bandipora", "Baramulla", "Budgam", "Doda", "Ganderbal", "Jammu", "Kathua", "Kishtwar", "Kulgam", "Kupwara", "Poonch", "Pulwama", "Rajouri", "Ramban", "Reasi", "Samba", "Shopian", "Srinagar", "Udhampur"],
  "Ladakh": ["Kargil", "Leh"],
  "Lakshadweep": ["Kavaratti"],
  "Puducherry": ["Karaikal", "Mahe", "Puducherry", "Yanam"]
};

const ECOURT_API_BASE_URL = "https://webapi.ecourtsindia.com";
const ECOURT_API_LIVE_KEY = "eci_live_xa1sf33hvxfl9tajxq7idf1funcpniym";

export default function CaseSearch({ userId, onCaseAdded, trackedCaseIds }: CaseSearchProps) {
  const [query, setQuery] = useState('');
  const [searchBy, setSearchBy] = useState<'all' | 'cnr' | 'party' | 'company' | 'name'>('all');
  const [selectedState, setSelectedState] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Case[]>([]);
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  
  // Track if search was executed to filter list behavior
  const [hasSearched, setHasSearched] = useState(false);
  
  // Bulk selection states
  const [bulkSelectedIds, setBulkSelectedIds] = useState<string[]>([]);
  const [bulkTracking, setBulkTracking] = useState(false);

  const handleStateChange = (stateName: string) => {
    setSelectedState(stateName);
    setSelectedDistrict('all'); // Reset district when state changes
  };

  const fetchSearchResults = useCallback(async (qVal = query, stateVal = selectedState, distVal = selectedDistrict, byVal = searchBy) => {
    setLoading(true);
    setError('');
    setSelectedCase(null);
    setBulkSelectedIds([]); // Clear previous selections
    
    try {
      const params = new URLSearchParams();
      if (qVal.trim()) params.append('q', qVal.trim());
      if (stateVal !== 'all') params.append('state', stateVal);
      if (distVal !== 'all') params.append('district', distVal);
      params.append('searchBy', byVal);

      const res = await fetch(`/api/cases/search?${params.toString()}`);
      if (!res.ok) throw new Error("Could not fetch search data from E-Court Registry");
      const data = await res.json();
      setResults(data);
      setHasSearched(true);
    } catch (err: any) {
      setError(err.message || "Failed search query.");
    } finally {
      setLoading(false);
    }
  }, [query, selectedState, selectedDistrict, searchBy]);

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    fetchSearchResults(query, selectedState, selectedDistrict, searchBy);
  };

  // Fetch initial default case records once on component mount
  useEffect(() => {
    fetchSearchResults('', 'all', 'all', 'all');
  }, []);

  const handleQuickSearch = (term: string) => {
    setQuery(term);
    setSearchBy('all');
    fetchSearchResults(term, selectedState, selectedDistrict, 'all');
  };

  const handleResetFilters = () => {
    setQuery('');
    setSelectedState('all');
    setSelectedDistrict('all');
    setSearchBy('all');
    fetchSearchResults('', 'all', 'all', 'all');
  };

  const trackCase = async (c: Case) => {
    setAddingId(c.id);
    try {
      const res = await fetch('/api/cases/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, caseId: c.id })
      });
      if (res.ok) {
        onCaseAdded();
        setBulkSelectedIds(prev => prev.filter(id => id !== c.id));
        fetch('/api/scheduler/run', { method: 'POST' }).catch(e => console.error(e));
      } else {
        const errData = await res.json();
        alert(errData.error || "Could not track case");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAddingId(null);
    }
  };

  const handleBulkTrack = async () => {
    if (bulkSelectedIds.length === 0) return;
    setBulkTracking(true);
    try {
      const res = await fetch('/api/cases/track-bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, caseIds: bulkSelectedIds })
      });
      if (res.ok) {
        onCaseAdded();
        setBulkSelectedIds([]);
        fetch('/api/scheduler/run', { method: 'POST' }).catch(e => console.error(e));
      } else {
        const errData = await res.json();
        alert(errData.error || "Could not track selected cases");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBulkTracking(false);
    }
  };

  const toggleBulkSelection = (caseId: string) => {
    setBulkSelectedIds(prev => 
      prev.includes(caseId) 
        ? prev.filter(id => id !== caseId) 
        : [...prev, caseId]
    );
  };

  const eligibleCases = results.filter(c => !trackedCaseIds.includes(c.id));
  const isAllEligibleSelected = eligibleCases.length > 0 && eligibleCases.every(c => bulkSelectedIds.includes(c.id));

  const toggleSelectAllEligible = () => {
    if (isAllEligibleSelected) {
      const eligibleIds = eligibleCases.map(c => c.id);
      setBulkSelectedIds(prev => prev.filter(id => !eligibleIds.includes(id)));
    } else {
      const eligibleIds = eligibleCases.map(c => c.id);
      setBulkSelectedIds(prev => {
        const next = [...prev];
        eligibleIds.forEach(id => {
          if (!next.includes(id)) next.push(id);
        });
        return next;
      });
    }
  };

  const availableDistricts = selectedState !== 'all' && ALL_INDIAN_STATES_AND_DISTRICTS[selectedState]
    ? ALL_INDIAN_STATES_AND_DISTRICTS[selectedState]
    : Object.values(ALL_INDIAN_STATES_AND_DISTRICTS).flat();

  return (
    <div className="bg-white rounded-2xl border border-slate-150 p-6 shadow-sm">
      
      {/* Search Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
          <h2 className="text-xl font-display font-bold text-slate-900 flex items-center space-x-2">
            <Landmark className="h-5 w-5 text-amber-600" />
            <span>Official E-Court Search Portal</span>
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Query Indian district & high court registries directly by Name, CNR Number, Party Name, or Company Name with district-level state jurisdiction filters.
        </p>
      </div>

      {/* Query Form */}
      <form onSubmit={handleSearch} className="space-y-3 mb-6 bg-slate-50 p-4 border border-slate-200/80 rounded-2xl">
        {/* Search Query Input & Submit */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Name, CNR Number, Party Name, Advocate Name, Company Name..."
              className="w-full pl-9 pr-8 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 bg-white"
              id="input-case-search"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-slate-900 text-amber-400 hover:bg-slate-800 border border-slate-800 hover:border-amber-400/20 px-6 py-2.5 rounded-xl text-sm font-semibold flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
            id="btn-search-cases"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <span>Search</span>
            )}
          </button>
        </div>

        {/* Active Filters & Reset Bar */}
        {query && (
          <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between flex-wrap gap-2 text-xs">
            <div className="flex items-center flex-wrap gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500">Active Query:</span>
              <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                Term: "{query}"
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-rose-600 hover:text-rose-800 flex items-center space-x-1 cursor-pointer bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg border border-rose-200 transition-colors"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Clear Search</span>
            </button>
          </div>
        )}
      </form>

      {/* Bulk Track Notification Banner */}
      {bulkSelectedIds.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 mb-6 text-white flex items-center justify-between animate-fade-in shadow-md">
          <div className="flex items-center space-x-3">
            <div className="bg-amber-500 text-slate-950 px-2.5 py-1 rounded-lg font-extrabold text-sm flex items-center justify-center">
              {bulkSelectedIds.length}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-100">Multiple Cases Selected</p>
              <p className="text-[10px] text-slate-400">Ready to track and sync concurrently to your dashboard portfolio</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setBulkSelectedIds([])}
              className="text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded transition-colors font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBulkTrack}
              disabled={bulkTracking}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all cursor-pointer shadow-sm"
              id="btn-track-selected-bulk"
            >
              {bulkTracking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Bind Selected ({bulkSelectedIds.length})</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Main Results grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Left Side: Result List */}
        <div>
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Official Registry Matches ({results.length})
            </h3>
            
            {eligibleCases.length > 0 && (
              <button
                type="button"
                onClick={toggleSelectAllEligible}
                className="text-xs text-amber-700 hover:text-amber-800 font-semibold flex items-center space-x-1.5 cursor-pointer bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-200/60 transition-colors"
              >
                <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-all ${
                  isAllEligibleSelected 
                    ? 'bg-amber-500 border-amber-600 text-slate-950' 
                    : 'border-slate-350 bg-white'
                }`}>
                  {isAllEligibleSelected && <Check className="h-2.5 w-2.5 stroke-[3.5] text-slate-950" />}
                </div>
                <span>{isAllEligibleSelected ? 'Deselect All' : 'Select All Matches'}</span>
              </button>
            )}
          </div>
          
          {error && <p className="text-xs text-rose-600 mb-2">{error}</p>}
          
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {results.length === 0 ? (
              <div className="p-6 text-center border border-dashed border-slate-200 rounded-2xl bg-slate-50 space-y-3">
                {hasSearched ? (
                  <div className="bg-rose-50/80 border border-rose-200 rounded-xl p-5 text-center space-y-2">
                    <AlertCircle className="h-8 w-8 text-rose-500 mx-auto" />
                    <h4 className="text-sm font-bold text-rose-950">No E-Court Filing Found</h4>
                    <p className="text-xs text-rose-800 font-medium">
                      Case is not filed on this Name, CNR, Party Name, or Company Name
                      {selectedState !== 'all' ? ` in ${selectedState}` : ''}
                      {selectedDistrict !== 'all' ? ` (${selectedDistrict} District)` : ''}.
                    </p>
                    <p className="text-[11px] text-rose-600">
                      Search parameter: <span className="font-mono bg-rose-100 px-1.5 py-0.5 rounded font-bold">{query || "All Records"}</span> via filter category <span className="font-semibold uppercase text-rose-900">{searchBy}</span>.
                    </p>
                  </div>
                ) : (
                  <div className="py-8 space-y-2">
                    <Search className="h-8 w-8 text-slate-300 mx-auto stroke-[1.5]" />
                    <p className="text-slate-700 font-semibold text-xs">Ready for District E-Court Query</p>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                      Select State/District and filter type (CNR, Party Name, Company Name) above to query official court records.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              results.map(c => {
                const isTracked = trackedCaseIds.includes(c.id);
                const isSelected = selectedCase?.id === c.id;
                const isBulkSelected = bulkSelectedIds.includes(c.id);

                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCase(c)}
                    className={`p-3.5 border rounded-xl text-left cursor-pointer transition-all hover:shadow-sm ${
                      isSelected
                        ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                    id={`case-search-result-${c.id}`}
                  >
                    <div className="flex items-start space-x-3">
                      {!isTracked && (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleBulkSelection(c.id);
                          }}
                          className="mt-0.5 flex-shrink-0 cursor-pointer"
                        >
                          <div className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center transition-all ${
                            isBulkSelected
                              ? 'bg-amber-500 border-amber-600 text-slate-950'
                              : 'border-slate-300 bg-white hover:border-slate-400'
                          }`}>
                            {isBulkSelected && <Check className="h-3 w-3 stroke-[3]" />}
                          </div>
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start space-x-2">
                          <div className="flex flex-wrap gap-1">
                            <span className="text-[10px] uppercase font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 rounded">
                              {c.caseNumber}
                            </span>
                            {c.cnrNumber && (
                              <span className="text-[10px] uppercase font-mono text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                                CNR: {c.cnrNumber}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono flex-shrink-0">
                            Filed: {c.filingDate}
                          </span>
                        </div>
                        
                        <h4 className="text-sm font-semibold text-slate-900 mt-2 line-clamp-1">
                          {c.title}
                        </h4>
                        
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[11px] text-slate-500">
                          <div className="flex items-center space-x-1">
                            <Building className="h-3 w-3 text-slate-400" />
                            <span className="line-clamp-1">{c.court}</span>
                          </div>
                          {(c.state || c.district) && (
                            <div className="flex items-center space-x-1 text-slate-600 font-medium">
                              <MapPin className="h-3 w-3 text-amber-600" />
                              <span>{[c.district, c.state].filter(Boolean).join(', ')}</span>
                            </div>
                          )}
                        </div>

                        <div className="mt-3 flex justify-between items-center pt-2.5 border-t border-slate-100">
                          <span className="text-[11px] text-slate-500 italic line-clamp-1">
                            Category: {c.category}
                          </span>
                          
                          {isTracked ? (
                            <span className="text-[11px] text-emerald-600 font-semibold flex items-center space-x-0.5 flex-shrink-0">
                              <Check className="h-3 w-3" />
                              <span>Active Tracking</span>
                            </span>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                trackCase(c);
                              }}
                              disabled={addingId === c.id}
                              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-[10px] px-2.5 py-1 rounded transition-colors flex items-center space-x-1 cursor-pointer flex-shrink-0"
                              id={`btn-track-case-${c.id}`}
                            >
                              <Plus className="h-2.5 w-2.5" />
                              <span>{addingId === c.id ? "Linking..." : "Add to Dashboard"}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Preview & Detailed metadata */}
        <div className="border border-slate-200 rounded-2xl bg-slate-50 p-5 flex flex-col justify-between">
          {selectedCase ? (
            <div className="space-y-4 animate-fade-in" id="case-search-preview-panel">
              <div>
                <div className="flex flex-wrap gap-1.5 items-center">
                  <span className="text-xs uppercase font-mono bg-slate-900 text-amber-400 px-2.5 py-1 rounded-md border border-slate-800 font-bold">
                    {selectedCase.caseNumber}
                  </span>
                  {selectedCase.cnrNumber && (
                    <span className="text-xs uppercase font-mono bg-sky-900 text-sky-100 border border-sky-800 px-2.5 py-1 rounded-md font-bold">
                      CNR: {selectedCase.cnrNumber}
                    </span>
                  )}
                  {selectedCase.regNo && (
                    <span className="text-[11px] font-mono bg-slate-200 text-slate-800 px-2 py-0.5 rounded border border-slate-300 font-semibold">
                      Reg: {selectedCase.regNo}
                    </span>
                  )}
                  {selectedCase.judicialSection && (
                    <span className="text-[11px] font-mono bg-indigo-100 text-indigo-900 px-2 py-0.5 rounded border border-indigo-200 font-bold">
                      Sec: {selectedCase.judicialSection}
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-display font-bold text-slate-950 mt-3 leading-snug">
                  {selectedCase.title}
                </h3>
              </div>

              {/* Detailed Real JSON Grid */}
              <div className="space-y-3 text-xs text-slate-700 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                
                {/* Parties */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Petitioner / Plaintiff</span>
                    <span className="text-slate-900 font-semibold block mt-0.5">{selectedCase.petitioner}</span>
                    {selectedCase.petitionerAdvocates && selectedCase.petitionerAdvocates.length > 0 && (
                      <span className="text-[11px] text-indigo-700 font-medium block mt-0.5">
                        Counsel: {selectedCase.petitionerAdvocates.join(', ')}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Respondent / Defendant</span>
                    <span className="text-slate-900 font-semibold block mt-0.5">{selectedCase.respondent}</span>
                    {selectedCase.respondentAdvocates && selectedCase.respondentAdvocates.length > 0 && (
                      <span className="text-[11px] text-amber-800 font-medium block mt-0.5">
                        Counsel: {selectedCase.respondentAdvocates.join(', ')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Court & Bench */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Court / Jurisdiction</span>
                    <span className="text-slate-900 font-semibold block mt-0.5">{selectedCase.court}</span>
                    {(selectedCase.district || selectedCase.state) && (
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        {[selectedCase.district, selectedCase.state].filter(Boolean).join(', ')}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Judicial Bench</span>
                    <span className="text-slate-900 font-semibold block mt-0.5">{selectedCase.judge}</span>
                  </div>
                </div>

                {/* Key Dates */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pb-3 border-b border-slate-100 bg-slate-50 p-2.5 rounded-lg border border-slate-150">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Filing Date</span>
                    <span className="text-slate-800 font-mono font-bold">{selectedCase.filingDate || 'N/A'}</span>
                  </div>
                  {selectedCase.nextHearingDate && (
                    <div>
                      <span className="text-[10px] uppercase font-bold text-amber-700 block">Next Hearing</span>
                      <span className="text-amber-900 font-mono font-bold">{selectedCase.nextHearingDate}</span>
                    </div>
                  )}
                  {selectedCase.registrationDate && (
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Reg Date</span>
                      <span className="text-slate-800 font-mono font-bold">{selectedCase.registrationDate}</span>
                    </div>
                  )}
                  {selectedCase.decisionDate && (
                    <div>
                      <span className="text-[10px] uppercase font-bold text-emerald-700 block">Decision Date</span>
                      <span className="text-emerald-900 font-mono font-bold">{selectedCase.decisionDate}</span>
                    </div>
                  )}
                </div>

                {/* Acts & Category */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Acts & Sections</span>
                  <span className="text-slate-900 font-bold bg-amber-50 text-amber-900 px-2 py-1 rounded border border-amber-200 block mt-1">
                    {selectedCase.actsAndSections || selectedCase.category || "Code of Civil Procedure, 1908"}
                  </span>
                </div>

                {/* AI Keywords / Subject tags */}
                {selectedCase.aiKeywords && selectedCase.aiKeywords.length > 0 && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider mb-1">Subject Keywords</span>
                    <div className="flex flex-wrap gap-1">
                      {selectedCase.aiKeywords.map((kw, idx) => (
                        <span key={idx} className="bg-slate-100 text-slate-700 text-[10px] px-2 py-0.5 rounded border border-slate-200 font-medium">
                          #{kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

              </div>

              {/* Status & Action */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between flex-wrap gap-2">
                <div>
                  <div className="text-[10px] text-slate-400 font-mono uppercase font-bold">Case Status</div>
                  <div className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded mt-0.5 inline-block">
                    {selectedCase.currentStatus}
                  </div>
                </div>
                
                {trackedCaseIds.includes(selectedCase.id) ? (
                  <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1">
                    <Check className="h-3.5 w-3.5" />
                    <span>Tracked in System</span>
                  </div>
                ) : (
                  <button
                    onClick={() => trackCase(selectedCase)}
                    disabled={addingId === selectedCase.id}
                    className="bg-slate-900 hover:bg-slate-800 text-amber-400 border border-slate-800 font-bold text-xs px-4 py-2 rounded-xl flex items-center space-x-1.5 transition-all cursor-pointer shadow-sm"
                    id="btn-track-selected-case"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{addingId === selectedCase.id ? "Syncing..." : "Bind Case to Dashboard"}</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center py-20 text-slate-400 space-y-3">
              <FileText className="h-10 w-10 text-slate-300 stroke-[1.5]" />
              <div>
                <p className="text-xs font-semibold text-slate-600">No Case Selected</p>
                <p className="text-[11px] text-slate-400 max-w-xs mt-1">
                  Click on any matched registry card on the left to inspect its complete official filing papers, court, judge, state, and district details.
                </p>
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
