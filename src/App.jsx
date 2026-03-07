import { useEffect, useState } from "react";
import echo from "./echo";

function App() {

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [department, setDepartment] = useState("Depto 101");

  useEffect(() => {

    echo.channel("condominio-chat")
      .listen(".MessageSent", (e) => {

        setMessages((prev) => [
          ...prev,
          {
            department: e.department,
            message: e.message,
            mine: false
          }
        ]);

      });

  }, []);

  const sendMessage = async () => {

    if (!text.trim()) return;

    const newMessage = {
      department: department,
      message: text,
      mine: true
    };

    setMessages((prev) => [...prev, newMessage]);

    await fetch("http://localhost:8000/prueba-chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: text,
        department: department
      })
    });

    setText("");

  };

  return (

    <div style={{
      background: "#7f97d6",
      height: "100vh",
      padding: "20px",
      fontFamily: "sans-serif"
    }}>

      <h1 style={{
        textAlign: "center",
        color: "black"
      }}>
        Chat del Condominio
      </h1>

      <div style={{marginBottom:"10px"}}>

        <select
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          style={{
            padding:"8px",
            borderRadius:"8px",
            border:"none"
          }}
        >
          <option>Depto 101</option>
          <option>Depto 202</option>
          <option>Depto 303</option>
          <option>Conserjería</option>
        </select>

      </div>

      <div style={{
        background: "#5c77c4",
        padding: "20px",
        borderRadius: "10px",
        height: "65vh",
        overflowY: "auto"
      }}>

        {messages.map((msg, i) => (

          <div
            key={i}
            style={{
              background: "white",
              padding: "10px 15px",
              borderRadius: "15px",
              width: "fit-content",
              marginBottom: "10px",
              maxWidth: "60%",
              marginLeft: msg.mine ? "auto" : "0"
            }}
          >

            <strong style={{color:"black"}}>
              {msg.department}
            </strong>

            <div style={{color:"black"}}>
              {msg.message}
            </div>

          </div>

        ))}

      </div>

      <div style={{
        marginTop: "15px",
        display: "flex",
        gap: "10px"
      }}>

        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escribe un mensaje..."
          style={{
            flex: 1,
            padding: "12px",
            borderRadius: "10px",
            border: "none"
          }}
        />

        <button
          onClick={sendMessage}
          style={{
            background: "#1a237e",
            color: "white",
            border: "none",
            padding: "10px 20px",
            borderRadius: "10px",
            cursor: "pointer"
          }}
        >
          ➤
        </button>

      </div>

    </div>

  );

}

export default App;
