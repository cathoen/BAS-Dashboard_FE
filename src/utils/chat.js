import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import { getToken } from "./auth";

const BASE_URL = import.meta.env.VITE_BASE_URL;

let stompClient = null

export function getStompClient() {
   return stompClient;
}

export function connect(onMessage, topic){
    const socket = new SockJS(`${BASE_URL}/ws`);
    console.log(topic)
    stompClient = new Client({
        webSocketFactory: () => socket,
        debug: (str) => console.log(str),
        connectHeaders: {
            "Authorization": `Bearer ${getToken()}`,
            "Topic": topic
        }
    });

   stompClient = new Client({
      webSocketFactory: () => socket,
      debug: (str) => console.log(str),
      connectHeaders: {
         Authorization: `Bearer ${getToken()}`,
      },
   });

   stompClient.onConnect = (frame) => {
      console.log("Connected");
      stompClient.subscribe("/user/queue/messages", (message) => {
         onMessage(JSON.parse(message.body));
      });
   };

   stompClient.onStompError = (frame) => {
      console.error("Broker error:", frame.headers["message"], frame.body);
   };

   stompClient.activate();
}

export function send(object) {
   if (!stompClient || !stompClient.connected) {
      console.log("Error");
   } else {
      stompClient.publish({
         destination: "/app/chat",
         body: JSON.stringify(object),
      });
   }
}
