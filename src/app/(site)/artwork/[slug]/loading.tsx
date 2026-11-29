import { Bone, BreadcrumbBone, ButtonBone, Line, PrevNextBone, SkeletonPage } from "@/components/skeleton/skeleton";

// Mirrors the artwork page. From `lg` the gallery and details sit side by side: a portrait picture fitted to
// the viewport height (most works are portrait; the real shape isn't known yet) with a thumbnail row under it,
// and the details in a fixed-width column. Below `lg` the image takes the full width above the details.
// The height reserve matches ArtworkGallery's (9rem + 5.5rem for the thumbnails).
export default function ArtworkLoading() {
  return (
    <SkeletonPage label="Loading artwork" className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-16">
      <BreadcrumbBone />
      <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-12">
        <div className="flex flex-col gap-6 lg:gap-4">
          <Bone className="aspect-[4/3] w-full rounded-md lg:mx-auto lg:aspect-[3/4] lg:w-[min(100%,calc((100dvh-var(--header-height)-14.5rem)*0.75))]" />
          <div className="hidden justify-center gap-3 p-[3px] lg:flex">
            <Bone className="size-16 rounded-md" />
            <Bone className="size-16 rounded-md" />
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:pt-2">
          <div className="flex items-start justify-between gap-4">
            <Line h="h-8" width="w-2/3" />
            <Bone tone="border" className="size-[38px] shrink-0 rounded-full" />
          </div>
          <Line h="h-5" width="w-3/4" />
          <div className="flex gap-2">
            <Bone tone="border" className="h-[26px] w-16 rounded-full" />
            <Bone tone="border" className="h-[26px] w-20 rounded-full" />
          </div>
          <div className="flex max-w-2xl flex-col">
            <Line />
            <Line />
            <Line width="w-2/3" />
          </div>
          <Line h="h-5" width="w-1/2" />
          <div className="flex flex-col gap-2">
            <Line h="h-5" width="w-2/3" />
            <Line h="h-5" width="w-1/2" />
          </div>
          <div className="pt-2">
            <ButtonBone width="w-48" />
          </div>
        </div>
      </div>

      <PrevNextBone />
    </SkeletonPage>
  );
}
