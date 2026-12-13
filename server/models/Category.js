import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  name:{type:String,required:true,unique:true,trim:true,maxlength:60},
  description:{type:String,default:'',trim:true,maxlength:300},
  color:{type:String,default:'#5268df',match:/^#[0-9a-fA-F]{6}$/}
},{timestamps:true});
export default mongoose.models.Category || mongoose.model('Category',schema);
