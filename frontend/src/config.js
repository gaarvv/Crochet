// Shop-wide settings. Fill in the links you have; the footer shows only
// the ones that are set.
export const CURRENCY = '₹';

export const SOCIAL_LINKS = {
  instagram: '', // e.g. 'https://www.instagram.com/your-handle'
  whatsapp: '', // e.g. 'https://wa.me/91XXXXXXXXXX'
  pinterest: '', // e.g. 'https://www.pinterest.com/your-handle'
};

export const formatPrice = (amount) => CURRENCY + amount.toLocaleString('en-IN');
