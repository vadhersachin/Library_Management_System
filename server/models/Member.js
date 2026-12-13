import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  name:{type:String,required:true},
  email:{type:String,required:true,unique:true,lowercase:true},
  phone:{type:String,required:true,match:/^[0-9]{10}$/},
  studentId:{type:String,required:true,unique:true},
  department:{type:String,default:''},
  status:{type:String,enum:['active','inactive'],default:'active'},
  user:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null}
},{timestamps:true});
export default mongoose.models.Member || mongoose.model('Member',schema);
