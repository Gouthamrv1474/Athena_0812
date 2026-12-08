"use client";

import { SetupPage } from "../chrome";
import { Callout } from "../ui";
import { SegmentationSection } from "./market-channel";
import { SkuSection } from "./sku-pack";

/** Volume & SKU details and market/channel segmentation, merged into one setup step (UI review, 7 Dec). */
export function VolumeSkuSegmentationScreen({ id }: { id: string }) {
  return (
    <SetupPage
      id={id}
      slug="volume-sku-segmentation"
      title="Volume, SKU and Segmentations"
      subtitle="Configure pack specifications, then choose how the market is segmented. Each of the five categories has sub-categories you can rename or add to."
    >
      <SkuSection />
      <SegmentationSection />
      <Callout icon="callout-archive" title="About Volume, SKU and Segmentations">
        Defines baseline physical packs, and the distribution channel and provincial splits used for uptake modelling. Sub-category names differ by market, so rename or add to them as needed.
      </Callout>
    </SetupPage>
  );
}
