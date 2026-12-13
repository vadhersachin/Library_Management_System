import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  book:{type:mongoose.Schema.Types.ObjectId,ref:'Book',required:true},
  member:{type:mongoose.Schema.Types.ObjectId,ref:'Member',required:true},
  issuedAt:{type:Date,default:null},
  dueDate:{type:Date,required:true},
  returnedAt:{type:Date,default:null},
  status:{type:String,enum:['requested','issued','rejected','returned'],default:'issued'},
  fine:{type:Number,default:0},
  // Fine management (old documents simply lack these fields, so always query with $ne:true)
  finePaid:{type:Boolean,default:false},
  finePaidAt:{type:Date,default:null},
  fineWaived:{type:Boolean,default:false},
  fineNote:{type:String,default:''},
  // Notification bookkeeping
  dueSoonNotified:{type:Boolean,default:false},
  overdueNotifiedAt:{type:Date,default:null}
},{timestamps:true});
export default mongoose.models.Loan || mongoose.model('Loan',schema);
