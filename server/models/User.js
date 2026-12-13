import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  name:{type:String,required:true},
  email:{type:String,required:true,unique:true,lowercase:true,trim:true},
  password:{type:String,required:true},
  role:{type:String,enum:['admin','user']}
},{timestamps:true});
export default mongoose.models.User || mongoose.model('User',schema);
