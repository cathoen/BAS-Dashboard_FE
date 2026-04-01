import { useEffect, useRef } from "react";

export default function usePolling(callback, interval = 5000){

    const intervalRef = useRef();

    useEffect(() => {

        callback()

        intervalRef.current = setInterval(callback, interval)
        console.log("send")

        return () => {
            clearInterval(intervalRef.current)
        };
    }, [callback, interval])
}