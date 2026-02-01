import express from "express";
import { config } from "dotenv";
import db from "./db.js";
import userRoutes from "./routes/userRoutes.js";
import messageRoutes from "./routes/messagesRoutes.js";
import aiRoutes from "./routes/aiRoutes.js"
import cors from "cors";
import { Server, Socket } from "socket.io";
import http from "http";
import cookieParser from "cookie-parser"

config();
const app = express();
app.use(express.json());
app.use(cookieParser())

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use("/api/auth", userRoutes);
app.use("/api/messages", messageRoutes);
app.use('/api/ai',aiRoutes)


app.get("/", (req, res) => {
  res.status(200).json({ recived: true });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods:["GET","POST"],
    credentials: true,
  },
});

global.onlineUsers = new Map();

io.on("connection", (socket) => {
  // console.log("Socket connected:", socket.id);

  socket.on("join-room", (roomid) => {
    console.log("Someone is joined room");
    socket.join(roomid);
  });

  socket.on("add-user", (userId) => {
    console.log('entered to add user');
    onlineUsers.set(userId, socket.id);
    console.log([...onlineUsers]);

    io.emit("online-users", [...onlineUsers.keys()]);
  });

  socket.on("send-msg", (data) => {
    const sendUserSocket = onlineUsers.get(data.to);

    if (sendUserSocket) {
      socket.to(sendUserSocket).emit("msg-recieve", data.message);
    }
  });

  // calling to user
  socket.on("video-call", (from_to) => {
    const sendUserSocket = onlineUsers.get(from_to.reciver);

    if (sendUserSocket && io.sockets.sockets.get(sendUserSocket)) {
      socket.to(sendUserSocket).emit("video-call-by-someone", {
        from: from_to.caller,
        callerSocketId: socket.id,
      });
    } else {
      console.log("Receiver is offline");
    }
  });

  socket.on("ready-to-get-offer", (roomId) => {
    socket.to(roomId).emit("reciver-ready", "yes");
  });

  socket.on("offer", (roomId, offer) => {
    console.log("Enter to offer", roomId);
    socket.to(roomId).emit("offer", offer);
  });

  socket.on("answer", (roomId, answer) => {
    console.log("Enter to answer");
    socket.to(roomId).emit("answer", answer);
  });

  socket.on("ice-candidate", (roomId, candiate) => {
    console.log("Enter to ice-candidate");
    socket.to(roomId).emit("candiate", candiate);
  });

  socket.on('call-reject',(video_caller)=>{
    console.log('inside the call-reject',video_caller.current.callerSocketId);
    socket.to(video_caller.current.callerSocketId).emit('request_Reject',"msg")
  })

  socket.on('call-reject-msg',(msg)=>{
    
    socket.to(msg).emit('call-reject-msg',null)
    console.log(`socket id is ${msg}`);
  })

  // typing indicator

  socket.on('type-start',(to)=>{
    console.log([...onlineUsers.keys()],to);
    const sendUserSocket = onlineUsers.get(to)
    console.log(sendUserSocket);

  })

  socket.on('type-stop',(socketId)=>{
    
    socket.to(socketId).emit('type-stoped','msg')
  })

  socket.on("disconnect", () => {
    for (let [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        break;
      }
    }

    io.emit("online-users", [...onlineUsers.keys()]);
  });
});

// console.log(typeof onlineUsers);
server.listen(process.env.PORT, () => {
  console.log(`Server at ${process.env.PORT}`);
});
