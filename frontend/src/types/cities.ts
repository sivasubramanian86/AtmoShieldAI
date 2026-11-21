export interface CityOption {
  name: string;
  state: string;
  region: 'Metro' | 'NCR & North' | 'Central & West' | 'South & East' | 'Global';
  baselinePm25: number;
}

export const CITIES_CATALOG: CityOption[] = [
  // 1. Metro Cities
  { name: 'New Delhi', state: 'Delhi NCR', region: 'Metro', baselinePm25: 390.0 },
  { name: 'Mumbai', state: 'Maharashtra', region: 'Metro', baselinePm25: 180.0 },
  { name: 'Bengaluru', state: 'Karnataka', region: 'Metro', baselinePm25: 90.0 },
  { name: 'Kolkata', state: 'West Bengal', region: 'Metro', baselinePm25: 260.0 },
  { name: 'Chennai', state: 'Tamil Nadu', region: 'Metro', baselinePm25: 110.0 },
  { name: 'Hyderabad', state: 'Telangana', region: 'Metro', baselinePm25: 135.0 },
  { name: 'Pune', state: 'Maharashtra', region: 'Metro', baselinePm25: 140.0 },
  { name: 'Ahmedabad', state: 'Gujarat', region: 'Metro', baselinePm25: 220.0 },

  // 2. NCR & North India Airshed (Severe Winter Smog Hotspots)
  { name: 'Gurugram', state: 'Haryana', region: 'NCR & North', baselinePm25: 370.0 },
  { name: 'Noida', state: 'Uttar Pradesh', region: 'NCR & North', baselinePm25: 395.0 },
  { name: 'Faridabad', state: 'Haryana', region: 'NCR & North', baselinePm25: 380.0 },
  { name: 'Ghaziabad', state: 'Uttar Pradesh', region: 'NCR & North', baselinePm25: 415.0 },
  { name: 'Lucknow', state: 'Uttar Pradesh', region: 'NCR & North', baselinePm25: 340.0 },
  { name: 'Kanpur', state: 'Uttar Pradesh', region: 'NCR & North', baselinePm25: 375.0 },
  { name: 'Patna', state: 'Bihar', region: 'NCR & North', baselinePm25: 320.0 },
  { name: 'Varanasi', state: 'Uttar Pradesh', region: 'NCR & North', baselinePm25: 305.0 },
  { name: 'Agra', state: 'Uttar Pradesh', region: 'NCR & North', baselinePm25: 325.0 },
  { name: 'Jaipur', state: 'Rajasthan', region: 'NCR & North', baselinePm25: 240.0 },
  { name: 'Chandigarh', state: 'Punjab / Haryana', region: 'NCR & North', baselinePm25: 195.0 },
  { name: 'Ludhiana', state: 'Punjab', region: 'NCR & North', baselinePm25: 290.0 },
  { name: 'Amritsar', state: 'Punjab', region: 'NCR & North', baselinePm25: 280.0 },

  // 3. Central & West Urban Centers
  { name: 'Bhopal', state: 'Madhya Pradesh', region: 'Central & West', baselinePm25: 165.0 },
  { name: 'Indore', state: 'Madhya Pradesh', region: 'Central & West', baselinePm25: 155.0 },
  { name: 'Surat', state: 'Gujarat', region: 'Central & West', baselinePm25: 195.0 },
  { name: 'Nagpur', state: 'Maharashtra', region: 'Central & West', baselinePm25: 150.0 },
  { name: 'Vadodara', state: 'Gujarat', region: 'Central & West', baselinePm25: 175.0 },

  // 4. South & East Urban Centers
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', region: 'South & East', baselinePm25: 125.0 },
  { name: 'Coimbatore', state: 'Tamil Nadu', region: 'South & East', baselinePm25: 95.0 },
  { name: 'Kochi', state: 'Kerala', region: 'South & East', baselinePm25: 85.0 },
  { name: 'Guwahati', state: 'Assam', region: 'South & East', baselinePm25: 210.0 },
  { name: 'Bhubaneswar', state: 'Odisha', region: 'South & East', baselinePm25: 170.0 },

  // 5. Global Comparison Smog Basins
  { name: 'Lahore', state: 'Punjab, Pakistan', region: 'Global', baselinePm25: 420.0 },
  { name: 'Beijing', state: 'Jing-Jin-Ji, China', region: 'Global', baselinePm25: 230.0 },
  { name: 'Bakersfield', state: 'California, USA', region: 'Global', baselinePm25: 88.0 },
];
