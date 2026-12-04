import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import LoadingScreenVar1 from "../LoadingScreens/LoadingScreenVar1";
import LoadingScreenVar2 from "../LoadingScreens/LoadingScreenVar2";

const VARIANTS = [LoadingScreenVar1, LoadingScreenVar2];
let lastIndex = -1; // remembers the last pick so it doesn't repeat

function pickVariant() {
  let i;
  do {
    i = Math.floor(Math.random() * VARIANTS.length);
  } while (VARIANTS.length > 1 && i === lastIndex);
  lastIndex = i;
  return VARIANTS[i];
}

export default function Loading() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const to = state?.to ?? "/home";

  const [Variant] = useState(() => pickVariant());

  useEffect(() => {
    const t = setTimeout(() => navigate(to, { replace: true }), 2000);
    return () => clearTimeout(t);
  }, [navigate, to]);

  return <Variant />;
}