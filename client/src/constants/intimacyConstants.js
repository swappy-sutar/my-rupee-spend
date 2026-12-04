export const LOCATION_OPTIONS = [
  { value: 'home', label: 'Home' },
  { value: 'hotel', label: 'Hotel' },
  { value: 'private_location', label: 'Private Location' },
  { value: 'other', label: 'Other' },
  { value: 'custom', label: 'Custom Location' },
];

export const LOCATION_LABELS = {
  home: 'Home',
  hotel: 'Hotel',
  private_location: 'Private Location',
  other: 'Other',
  custom: 'Custom',
  not_recorded: 'Not Recorded',
};

export const PROTECTION_OPTIONS = [
  { value: 'condom', label: 'Condom' },
  { value: 'female_condom', label: 'Female Condom' },
  { value: 'birth_control_pills', label: 'Birth Control Pills' },
  { value: 'iud', label: 'IUD' },
  { value: 'contraceptive_injection', label: 'Contraceptive Injection' },
  { value: 'contraceptive_implant', label: 'Contraceptive Implant' },
  { value: 'contraceptive_patch', label: 'Contraceptive Patch' },
  { value: 'vaginal_ring', label: 'Vaginal Ring' },
  { value: 'diaphragm', label: 'Diaphragm' },
  { value: 'emergency_contraception', label: 'Emergency Contraception' },
  { value: 'withdrawal', label: 'Withdrawal' },
  { value: 'fertility_awareness', label: 'Fertility Awareness' },
  { value: 'sterilization', label: 'Sterilization' },
  { value: 'other_contraception', label: 'Other Contraception' },
  { value: 'no_protection', label: 'No Protection' },
  { value: 'not_recorded', label: 'Not Recorded' },
  { value: 'other', label: 'Other' },
];

export const PROTECTION_LABELS = Object.fromEntries(
  PROTECTION_OPTIONS.map((opt) => [opt.value, opt.label])
);

export const PRODUCT_GROUPS = [
  {
    group: 'Lubricants',
    items: [
      { value: 'water_based_lubricant', label: 'Water-Based Lubricant' },
      { value: 'silicone_based_lubricant', label: 'Silicone-Based Lubricant' },
      { value: 'oil_based_lubricant', label: 'Oil-Based Lubricant' },
      { value: 'warming_lubricant', label: 'Warming Lubricant' },
      { value: 'flavored_lubricant', label: 'Flavored Lubricant' },
    ],
  },
  {
    group: 'Condoms',
    items: [
      { value: 'latex_condoms', label: 'Latex Condoms' },
      { value: 'non_latex_condoms', label: 'Non-Latex Condoms' },
      { value: 'ultra_thin_condoms', label: 'Ultra-Thin Condoms' },
      { value: 'textured_condoms', label: 'Textured Condoms' },
      { value: 'flavored_condoms', label: 'Flavored Condoms' },
    ],
  },
  {
    group: 'Intimate Care',
    items: [
      { value: 'massage_oil', label: 'Massage Oil' },
      { value: 'massage_gel', label: 'Massage Gel' },
      { value: 'intimate_wipes', label: 'Intimate Wipes' },
      { value: 'intimate_cleanser', label: 'Intimate Cleanser' },
      { value: 'personal_moisturizer', label: 'Personal Moisturizer' },
    ],
  },
  {
    group: 'Contraceptive Products',
    items: [
      { value: 'contraceptive_gel', label: 'Contraceptive Gel' },
      { value: 'spermicide', label: 'Spermicide' },
      { value: 'emergency_contraceptive', label: 'Emergency Contraceptive' },
    ],
  },
  {
    group: 'Other',
    items: [{ value: 'other_products', label: 'Other Products' }],
  },
];

export const PRODUCT_OPTIONS = PRODUCT_GROUPS.flatMap((g) => g.items);

export const PRODUCT_LABELS = Object.fromEntries(
  PRODUCT_OPTIONS.map((opt) => [opt.value, opt.label])
);

export const INTIMACY_NAV_ITEMS = [
  { to: '/intimacy', label: 'Dashboard', end: true },
  { to: '/intimacy/history', label: 'History' },
  { to: '/intimacy/calendar', label: 'Calendar' },
  { to: '/intimacy/statistics', label: 'Statistics' },
  { to: '/intimacy/privacy', label: 'Privacy' },
];
