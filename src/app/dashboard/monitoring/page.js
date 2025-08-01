"use client";

import { useState, useEffect, useRef } from "react";
import { db, database } from "../../../firebase";
import {
  doc,
  getDoc,
  updateDoc,
  collection,
  onSnapshot,
  addDoc,
} from "firebase/firestore";
import { ref, onValue } from "firebase/database";
import { useRouter } from "next/navigation";


const MonitoringScreen = () => {
  const uid = "webrtc_connection";
  const remoteVideoRef = useRef(null);
  const [connectionState, setConnectionState] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isHangingUp, setIsHangingUp] = useState(false);
  const [detectedEmotion, setDetectedEmotion] = useState("Loading...");
  const peerConnectionRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const unsubscribeRef = useRef(null);
  const router = useRouter();

  const configuration = {
    iceServers: [
      {
        urls: [
          "stun:stun1.l.google.com:19302",
          "stun:stun2.l.google.com:19302",
        ],
      },
    ],
  };

  useEffect(() => {
    listenForEmotion();
    return () => {
      hangUp();
    };
  }, []);

  useEffect(() => {
    if (remoteStreamRef.current && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
    }
  }, [connectionState]);

  const listenForEmotion = () => {
    const emotionRef = ref(database, "emotions");
    onValue(emotionRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setDetectedEmotion(data.emotion || "Unknown");
      }
    });
  };

  const joinRoom = async () => {
    try {
      setIsLoading(true);
      setConnectionState(true);

      const roomRef = doc(db, "rooms", uid);
      const roomSnapshot = await getDoc(roomRef);

      if (roomSnapshot.exists()) {
        peerConnectionRef.current = new RTCPeerConnection(configuration);
        const peerConnection = peerConnectionRef.current;

        registerPeerConnectionListeners(peerConnection);

        const calleeCandidatesCollection = collection(
          roomRef,
          "calleeCandidates"
        );
        peerConnection.onicecandidate = (event) => {
          if (event.candidate) {
            console.log("ICE candidate:", event.candidate);
            addDoc(calleeCandidatesCollection, event.candidate.toJSON());
          }
        };

        peerConnection.ontrack = (event) => {
          console.log("Got remote track:", event.streams[0]);
          if (!remoteStreamRef.current) {
            remoteStreamRef.current = new MediaStream();
          }
          event.streams[0].getTracks().forEach((track) => {
            remoteStreamRef.current.addTrack(track);
          });
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = remoteStreamRef.current;
          }
        };

        const data = roomSnapshot.data();
        await peerConnection.setRemoteDescription(
          new RTCSessionDescription(data.offer)
        );
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);

        await updateDoc(roomRef, {
          answer: { type: answer.type, sdp: answer.sdp },
        });

        // Store the unsubscribe function
        unsubscribeRef.current = onSnapshot(
          collection(roomRef, "callerCandidates"),
          (snapshot) => {
            snapshot.docChanges().forEach((change) => {
              try {
                if (
                  peerConnectionRef.current &&
                  peerConnectionRef.current.connectionState !== "closed"
                ) {
                  const data = change.doc.data();
                  console.log("Got new remote ICE candidate:", data);
                  peerConnectionRef.current.addCandidate(
                    new RTCIceCandidate(data)
                  );
                }
              } catch (error) {
                console.log("Esception suppressed");
              }
            });
          }
        );
      }
    } catch (e) {
      console.error("Exception occurred:", e);
      setConnectionState(false);
    } finally {
      setIsLoading(false);
    }
  };

  const hangUp = async () => {
    try {
      setIsHangingUp(true);
      setConnectionState(false);

      if (remoteStreamRef.current) {
        remoteStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }

      const roomRef = doc(db, "rooms", uid);
      await Promise.all([updateDoc(roomRef, { answer: null })]);

      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = null;
      }
    } catch (e) {
      console.error("Exception occurred:", e);
      setConnectionState(true);
    } finally {
      setIsHangingUp(false);
    }
  };

  const registerPeerConnectionListeners = (peerConnection) => {
    peerConnection.onicegatheringstatechange = () =>
      console.log("ICE gathering state:", peerConnection.iceGatheringState);
    peerConnection.onconnectionstatechange = () =>
      console.log("Connection state:", peerConnection.connectionState);
    peerConnection.onsignalingstatechange = () =>
      console.log("Signaling state:", peerConnection.signalingState);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white">
      <nav className="bg-black/80 backdrop-blur-md border-b border-gray-800 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <p
            className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text hover:from-blue-300 hover:to-purple-400 transition-all duration-300"
          >
            Accident Detection Authority
          </p>
          
        </div>
      </nav>
      <div className="p-5 text-center">
        <h1 className="text-2xl font-bold mb-4">Live Monitoring Session</h1>
        <div className="flex justify-center gap-4 mb-4">
          <button
            className={`px-4 py-2 text-white rounded ${
              !connectionState
                ? "bg-green-500 hover:bg-green-600"
                : "bg-red-500"
            } disabled:opacity-50`}
            onClick={joinRoom}
            disabled={connectionState}
          >
            {isLoading ? <span>Loading...</span> : "Connect"}
          </button>
          <button
            className={`px-4 py-2 text-white rounded ${
              connectionState ? "bg-red-500 hover:bg-red-600" : "bg-blue-500"
            } disabled:opacity-50`}
            onClick={async () => {
              await hangUp();
              router.push("/dashboard");
            }}
            disabled={!connectionState}
          >
            {isHangingUp ? <span>Hanging up...</span> : "Disconnect"}
          </button>
        </div>
        <p className="text-lg mb-4">Analysis: {detectedEmotion.toUpperCase()}</p>
        <div className="mt-4">
          {connectionState ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full max-w-xl mx-auto border border-gray-300 rounded"
            />
          ) : (
            <p className="text-gray-500">Start Monitoring...</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default MonitoringScreen;
