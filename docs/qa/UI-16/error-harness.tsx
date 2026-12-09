"use client";
import { useState } from "react";
export default function TestError() {
 const [fail,setFail]=useState(false);
 if(fail) throw new Error("UI16_PRIVATE_SENTINEL");
 return <button onClick={()=>setFail(true)}>Trigger isolated UI-16 error</button>;
}
