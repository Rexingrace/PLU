export interface RegionData {
  name: string;
  districts: {
    name: string;
    subcounties: string[];
    submitted: number;
    pending: number;
    approved: number;
    rejected: number;
    growth: string;
  }[];
}

export const UGANDA_REGIONS: RegionData[] = [
  {
    name: 'Central',
    districts: [
      {
        name: 'Kampala',
        subcounties: ['Central Division', 'Kawempe', 'Makindye', 'Nakawa', 'Rubaga'],
        submitted: 1842,
        pending: 214,
        approved: 1628,
        rejected: 0,
        growth: '+12.4%',
      },
      {
        name: 'Wakiso',
        subcounties: ['Busiro South', 'Busiro North', 'Kyadondo East', 'Entebbe Municipality'],
        submitted: 1604,
        pending: 189,
        approved: 1415,
        rejected: 0,
        growth: '+10.8%',
      },
      {
        name: 'Mukono',
        subcounties: ['Mukono Municipality', 'Goma', 'Nakifuma', 'Ntenjeru'],
        submitted: 980,
        pending: 112,
        approved: 868,
        rejected: 0,
        growth: '+8.1%',
      },
      {
        name: 'Masaka',
        subcounties: ['Nyendo-Mukungwe', 'Kimanya-Kabonera', 'Bukoto'],
        submitted: 890,
        pending: 95,
        approved: 795,
        rejected: 0,
        growth: '+7.4%',
      },
    ],
  },
  {
    name: 'Eastern',
    districts: [
      {
        name: 'Jinja',
        subcounties: ['Jinja Central', 'Walukuba', 'Mpumudde', 'Bugembe'],
        submitted: 1421,
        pending: 103,
        approved: 1318,
        rejected: 0,
        growth: '+9.2%',
      },
      {
        name: 'Mbale',
        subcounties: ['Industrial Division', 'Northern Division', 'Bungokho'],
        submitted: 820,
        pending: 84,
        approved: 736,
        rejected: 0,
        growth: '+6.9%',
      },
      {
        name: 'Tororo',
        subcounties: ['Tororo Municipality', 'West Budama', 'Tororo County'],
        submitted: 640,
        pending: 61,
        approved: 579,
        rejected: 0,
        growth: '+5.3%',
      },
      {
        name: 'Soroti',
        subcounties: ['Soroti City East', 'Soroti City West', 'Dakabela'],
        submitted: 590,
        pending: 52,
        approved: 538,
        rejected: 0,
        growth: '+6.1%',
      },
    ],
  },
  {
    name: 'Northern',
    districts: [
      {
        name: 'Gulu',
        subcounties: ['Bardege-Layibi', 'Pece-Laroo', 'Aswa'],
        submitted: 1210,
        pending: 115,
        approved: 1095,
        rejected: 0,
        growth: '+11.5%',
      },
      {
        name: 'Arua',
        subcounties: ['Arua Central', 'Ayivu Division', 'Vurra'],
        submitted: 910,
        pending: 88,
        approved: 822,
        rejected: 0,
        growth: '+8.0%',
      },
      {
        name: 'Lira',
        subcounties: ['Lira Central', 'Ojwina', 'Erute'],
        submitted: 870,
        pending: 74,
        approved: 796,
        rejected: 0,
        growth: '+7.6%',
      },
      {
        name: 'Kitgum',
        subcounties: ['Kitgum Municipality', 'Chua East', 'Chua West'],
        submitted: 490,
        pending: 41,
        approved: 449,
        rejected: 0,
        growth: '+4.8%',
      },
    ],
  },
  {
    name: 'Western',
    districts: [
      {
        name: 'Mbarara',
        subcounties: ['Kakoba', 'Kamukuzi', 'Nyamitanga', 'Kakiika'],
        submitted: 1350,
        pending: 110,
        approved: 1240,
        rejected: 0,
        growth: '+9.9%',
      },
      {
        name: 'Fort Portal',
        subcounties: ['Central Division', 'North Division', 'Burahya'],
        submitted: 780,
        pending: 69,
        approved: 711,
        rejected: 0,
        growth: '+6.5%',
      },
      {
        name: 'Kabale',
        subcounties: ['Central Division', 'Northern Division', 'Ndorwa'],
        submitted: 710,
        pending: 58,
        approved: 652,
        rejected: 0,
        growth: '+5.7%',
      },
      {
        name: 'Kasese',
        subcounties: ['Kasese Municipality', 'Bukonzo East', 'Busongora'],
        submitted: 690,
        pending: 63,
        approved: 627,
        rejected: 0,
        growth: '+6.2%',
      },
    ],
  },
];

export interface DiasporaContinentData {
  continent: string;
  countries: {
    country: string;
    chapter: string;
    submitted: number;
    pending: number;
    approved: number;
    growth: string;
  }[];
}

export const DIASPORA_REGIONS: DiasporaContinentData[] = [
  {
    continent: 'Europe',
    countries: [
      {
        country: 'United Kingdom',
        chapter: 'London & Midlands Chapter',
        submitted: 4812,
        pending: 321,
        approved: 4491,
        growth: '+14.2%',
      },
      {
        country: 'Sweden & Nordics',
        chapter: 'Stockholm Chapter',
        submitted: 920,
        pending: 62,
        approved: 858,
        growth: '+8.7%',
      },
    ],
  },
  {
    continent: 'North America',
    countries: [
      {
        country: 'United States',
        chapter: 'Dallas, DMV & Boston Chapter',
        submitted: 5102,
        pending: 287,
        approved: 4815,
        growth: '+16.5%',
      },
      {
        country: 'Canada',
        chapter: 'Toronto & Vancouver Chapter',
        submitted: 1842,
        pending: 104,
        approved: 1738,
        growth: '+11.0%',
      },
    ],
  },
  {
    continent: 'Middle East',
    countries: [
      {
        country: 'United Arab Emirates',
        chapter: 'Dubai & Abu Dhabi Chapter',
        submitted: 3210,
        pending: 240,
        approved: 2970,
        growth: '+21.3%',
      },
      {
        country: 'Qatar',
        chapter: 'Doha Chapter',
        submitted: 1140,
        pending: 82,
        approved: 1058,
        growth: '+13.1%',
      },
    ],
  },
  {
    continent: 'Africa (Cross-Border)',
    countries: [
      {
        country: 'Kenya',
        chapter: 'Nairobi & Mombasa Chapter',
        submitted: 2180,
        pending: 154,
        approved: 2026,
        growth: '+10.4%',
      },
      {
        country: 'South Africa',
        chapter: 'Johannesburg & Pretoria Chapter',
        submitted: 1450,
        pending: 98,
        approved: 1352,
        growth: '+9.0%',
      },
    ],
  },
];
