import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  user:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},
  title:{type:String,required:true},
  message:{type:String,default:''},
  type:{type:String,enum:['info','success','warning','danger'],default:'info'},
  link:{type:String,default:''},
  read:{type:Boolean,default:false}
},{timestamps:true});
export default mongoose.models.Notification || mongoose.model('Notification',schema);
