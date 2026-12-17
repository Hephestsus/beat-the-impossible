import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import type { CustomGame } from "../api/types";
import { ErrorText, Loading } from "../components/ui";
import ChainGame from "../games/ChainGame";
import CraftGame from "../games/CraftGame";
import RpgGame from "../games/RpgGame";
import NotFound from "./NotFound";

export default function Play() {
  const { mode, customId } = useParams();
  if (customId) return <CustomPlay key={customId} id={customId} />;
  switch (mode) {
    case "classic":
    case "scale":
    case "battle":
    case "chaos":
      return <ChainGame key={mode} mode={mode} />;
    case "craft":
      return <CraftGame />;
    case "rpg":
      return <RpgGame />;
    default:
      return <NotFound />;
  }
}

function CustomPlay({ id }: { id: string }) {
  const [game, setGame] = useState<CustomGame | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api
      .get(`/custom-games/${id}`)
      .then((r) => setGame(r.data.game))
      .catch((e) => setError(errorMessage(e)));
  }, [id]);
  if (error)
    return (
      <div>
        <ErrorText error={error} />
        <Link to="/community">Back to community</Link>
      </div>
    );
  if (!game) return <Loading />;
  return <ChainGame mode="classic" custom={game} />;
}
