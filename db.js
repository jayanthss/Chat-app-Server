import mongoose from "mongoose"
import {config} from "dotenv"
config()

mongoose.connect(process.env.Mongo_Url)

const db = mongoose.connection

db.on("connected",()=>{
  console.log("MongoDB is connected");
})

db.on("error" ,(er)=>{
  console.log(`MongoDb error = ${er}`);
})

db.on("disconnected",()=>{
  console.log("Mongodb is Disconnected..");
})

export default db