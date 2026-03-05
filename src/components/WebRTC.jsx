import { useEffect, useRef } from "react";
import { io } from "socket.io-client";

const socket = io("http://localhost:3001");

export default function WebRTC() {

  const localVideo = useRef(null);
  const remoteVideo = useRef(null);
  const pc = useRef(null);

  useEffect(() => {

    pc.current = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" }
      ]
    });

    pc.current.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("signal", { candidate: event.candidate });
      }
    };

    pc.current.ontrack = (event) => {
      remoteVideo.current.srcObject = event.streams[0];
    };

    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then(stream => {

        localVideo.current.srcObject = stream;

        stream.getTracks().forEach(track => {
          pc.current.addTrack(track, stream);
        });

      });

    socket.on("signal", async (data) => {

      if (data.sdp) {

        await pc.current.setRemoteDescription(new RTCSessionDescription(data.sdp));

        if (data.sdp.type === "offer") {

          const answer = await pc.current.createAnswer();
          await pc.current.setLocalDescription(answer);

          socket.emit("signal", { sdp: pc.current.localDescription });

        }

      }

      if (data.candidate) {
        await pc.current.addIceCandidate(new RTCIceCandidate(data.candidate));
      }

    });

  }, []);

  const startCall = async () => {

    const offer = await pc.current.createOffer();
    await pc.current.setLocalDescription(offer);

    socket.emit("signal", { sdp: pc.current.localDescription });

  };

  return (
    <div>
      <h2>WebRTC React Demo</h2>

      <video ref={localVideo} autoPlay playsInline muted width="300" />
      <video ref={remoteVideo} autoPlay playsInline width="300" />

      <div>
        <button onClick={startCall}>Start Call</button>
      </div>
    </div>
  );
}