import { useEffect, useRef } from "react";
import ProductionMatchExperience from "./ProductionMatchExperience";
import { createLiveSocketAdapter } from "./matchAdapters";

export default function LiveBabylonMatchExperience({
  session,
  options,
  completion,
  seasonResult,
  campaignContinuationReady,
  onContinueCampaign,
  onContinueJourney,
  onOpenReplay,
  onOpenMatches,
  onOpenEarnedPack,
  onRendererFailure,
  onLeaveMatch
}) {
  const adapterRef = useRef(null);
  if (!adapterRef.current) {
    adapterRef.current = createLiveSocketAdapter({
      session,
      onLeaveMatch
    });
  }

  useEffect(() => () => adapterRef.current?.dispose(), []);

  return (
    <ProductionMatchExperience
      adapter={adapterRef.current}
      options={options}
      completion={completion}
      seasonResult={seasonResult}
      campaignContinuationReady={campaignContinuationReady}
      onContinueCampaign={onContinueCampaign}
      onContinueJourney={onContinueJourney}
      onOpenReplay={onOpenReplay}
      onOpenMatches={onOpenMatches}
      onOpenEarnedPack={onOpenEarnedPack}
      onRendererFailure={onRendererFailure}
    />
  );
}
