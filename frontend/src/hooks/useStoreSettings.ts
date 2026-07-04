"use client";

import { useState, useEffect } from "react";

export interface StoreSettings {
  id:                 number;
  serviceCharge:      number;  // percentage, e.g. 10 = 10%
  taxRate:            number;  // percentage, e.g. 5  = 5%
  expressFee:         number;  // flat amount
  minimumOrderAmount: number;  // flat amount
}

const DEFAULTS: StoreSettings = {
  id:                 1,
  serviceCharge:      0,
  taxRate:            5,
  expressFee:         700,
  minimumOrderAmount: 0,
};

export function useStoreSettings(): StoreSettings {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULTS);

  useEffect(() => {
    fetch("/api/v1/store-settings")
      .then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); })
      .then((data) => {
        const num = (v: unknown, fallback: number) => {
          const n = Number(v);
          return Number.isFinite(n) ? n : fallback;
        };
        setSettings({
          id:                 Number(data.id) || DEFAULTS.id,
          serviceCharge:      num(data.serviceCharge, DEFAULTS.serviceCharge),
          taxRate:            num(data.taxRate, DEFAULTS.taxRate),
          expressFee:         num(data.expressFee, DEFAULTS.expressFee),
          minimumOrderAmount: num(data.minimumOrderAmount, DEFAULTS.minimumOrderAmount),
        });
      })
      .catch(() => { /* keep defaults on error */ });
  }, []);

  return settings;
}
