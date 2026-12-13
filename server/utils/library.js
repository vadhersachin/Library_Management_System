import Book from '../models/Book.js';
import Category from '../models/Category.js';

// Read env lazily: dotenv.config() runs after the ES module imports are evaluated.
export const finePerDay=()=>Number(process.env.FINE_PER_DAY)||5;
export const calcFine=(due,until=new Date())=>Math.max(0,Math.ceil((new Date(until)-new Date(due))/86400000))*finePerDay();

// Make sure the Category collection contains every category already used by books (non-destructive).
export async function seedCategories(){
  const names=new Set((await Book.distinct('category')).map(x=>(x||'').trim()).filter(Boolean));
  names.add('General');
  const existing=new Set((await Category.find().select('name')).map(c=>c.name.toLowerCase()));
  for(const name of names)if(!existing.has(name.toLowerCase()))await Category.create({name});
}

export const escapeRegex=s=>String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
