import ShareBigGames from '../../big-games/ShareBigGames';
import { opponentSnapshot } from '../../lib/bigGameCard';

export default function ShareOpponent(props: Parameters<typeof opponentSnapshot>[0]) {
  const snapshot = opponentSnapshot(props);
  return snapshot && <ShareBigGames {...snapshot} locale={props.locale} />;
}
