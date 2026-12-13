import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  title:{type:String,required:true},
  author:{type:String,required:true},
  isbn:{type:String,default:''},
  category:{type:String,default:'General'},
  coverImage:{type:String,default:''}, // e.g. /uploads/covers/abc123.jpg
  totalCopies:{type:Number,min:1,required:true},
  availableCopies:{type:Number,min:0,required:true}
},{timestamps:true});
export default mongoose.models.Book || mongoose.model('Book',schema);
