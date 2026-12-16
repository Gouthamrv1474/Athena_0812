"use client";

import { SetupPage } from "../chrome";
import { Callout } from "../ui";
import { SegmentationSection } from "./market-channel";
import { SkuSection } from "./sku-pack";

/** Volume & Selling unit details and market/channel segmentation, merged into one setup step (UI review, 7 Dec). */
export function VolumeSkuSegmentationScreen({ id }: { id: string }) {
  return (
    <SetupPage
      id={id}
      slug="volume-sku-segmentation"
      title="Market Segmentation and Selling unit details"
      subtitle="Choose how the market is segmented, then configure pack specifications. Each of the five categories has sub-categories you can rename or add to."
    >
      <SegmentationSection tree={false} />
      <SkuSection />
      <Callout icon="callout-archive" title="About Market Segmentation and Selling unit details">
        Defines baseline physical packs, and the distribution channel and provincial splits used for uptake modelling. Sub-category names differ by market, so rename or add to them as needed.
      </Callout>
    </SetupPage>
  );
}
