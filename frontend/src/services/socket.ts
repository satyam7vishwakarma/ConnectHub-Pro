
import { io } from "socket.io-client";

const socket = io(
  import.meta.env.VITE_SOCKET_URL ||
    "http://localhost:5001",
  {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,

    auth: (callback) => {
      callback({
        token: sessionStorage.getItem(
          "connecthub_token"
        ),
      });
    },
  }
);

export const connectSocket = () => {
  if (
    sessionStorage.getItem("connecthub_token") &&
    !socket.connected
  ) {
    socket.connect();
  }

  return socket;
};

export const disconnectSocket = () => {
  socket.disconnect();
};

export default socket;
