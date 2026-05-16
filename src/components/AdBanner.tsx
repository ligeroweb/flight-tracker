"use client";

import { useEffect, useRef } from "react";

interface AdBannerProps {
  dataAdSlot: string;
  dataAdFormat?: string;
  dataFullWidthResponsive?: boolean;
}

export default function AdBanner({
  dataAdSlot,
  dataAdFormat = "auto",
  dataFullWidthResponsive = true,
}: AdBannerProps) {
  const effectRan = useRef(false);

  useEffect(() => {
    if (effectRan.current === false) {
      try {
        // @ts-ignore
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (err) {
        console.error("AdSense Error:", err);
      }
    }
    return () => {
      effectRan.current = true;
    };
  }, []);

  return (
    <div className="w-full flex justify-center my-4 overflow-hidden">
      <ins
        className="adsbygoogle"
        style={{ display: "block", width: "100%" }}
        // Replace this with your actual Google AdSense Client ID
        data-ad-client="ca-pub-3647083662388108"
        data-ad-slot="3899993468"
        data-ad-format="auto"
        data-full-width-responsive={dataFullWidthResponsive.toString()}
      />
    </div>
  );
}
