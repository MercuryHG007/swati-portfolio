import Link from "next/link";
import { ImageUploader } from "@/components/admin/image-uploader";
import { ArtworkMultiSelect } from "@/components/admin/artwork-multi-select";
import { Field, FieldSet, Select, inputClass, buttonClass, secondaryButtonClass } from "@/components/admin/ui";
import { getAllArtworks } from "@/lib/admin-queries";
import { getYear } from "@/lib/format";

function toDateInputValue(date?: Date | string) {
  if (!date) return "";
  const value = typeof date === "string" ? new Date(date) : date;
  // Exhibition dates are month-precision (stored at UTC midnight on the 1st), so the input is YYYY-MM.
  return value.toISOString().slice(0, 7);
}

export async function ExhibitionForm({
  exhibition,
  action,
}: {
  exhibition?: {
    _id: unknown;
    title: string;
    slug: string;
    venue: string;
    city: string;
    country: string;
    type: string;
    startDate?: Date | string;
    endDate?: Date | string;
    description: string;
    editionGroup?: string;
    editionTitle?: string;
    images: { publicId: string; width: number; height: number; alt: string }[];
    status: string;
    artworks?: unknown[];
  };
  action: (formData: FormData) => void;
}) {
  const allArtworks = await getAllArtworks();
  const artworkOptions = allArtworks.map((artwork) => ({
    id: String(artwork._id),
    title: artwork.title,
    year: getYear(artwork.dateMade),
  }));
  const initialSelectedIds = (exhibition?.artworks ?? []).map(String);

  return (
    <form action={action} className="flex flex-col gap-4">
      {exhibition ? <input type="hidden" name="id" value={String(exhibition._id)} /> : null}

      <Field label="Title">
        <input name="title" defaultValue={exhibition?.title} required className={inputClass} />
      </Field>
      <Field label="Venue">
        <input name="venue" defaultValue={exhibition?.venue} required className={inputClass} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="City">
          <input name="city" defaultValue={exhibition?.city} className={inputClass} />
        </Field>
        <Field label="Country">
          <input name="country" defaultValue={exhibition?.country} className={inputClass} />
        </Field>
      </div>
      <Field label="Type">
        <Select name="type" defaultValue={exhibition?.type ?? "group"}>
          <option value="group">Group</option>
          <option value="solo">Solo</option>
        </Select>
      </Field>
      <FieldSet label="Dates">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start (month)">
            <input
              name="startDate"
              type="month"
              defaultValue={toDateInputValue(exhibition?.startDate)}
              required
              className={inputClass}
            />
          </Field>
          <Field label="End (month, optional)">
            <input
              name="endDate"
              type="month"
              defaultValue={toDateInputValue(exhibition?.endDate)}
              className={inputClass}
            />
          </Field>
        </div>
      </FieldSet>
      <Field label="Description">
        <textarea name="description" defaultValue={exhibition?.description} rows={4} className={inputClass} />
      </Field>
      <FieldSet label="Résumé grouping (optional)">
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Edition group"
            hint="Shows at the same venue with the same group name merge into one line on the LaTeX résumé, with every date listed. Not shown on the site."
          >
            <input name="editionGroup" defaultValue={exhibition?.editionGroup} className={inputClass} />
          </Field>
          <Field
            label="Merged title"
            hint="Title used for the merged line, e.g. “4th–7th International Annual Art Exhibition 2023–2026 by Mahsu Art Society”. Fill it on any one show in the group."
          >
            <input name="editionTitle" defaultValue={exhibition?.editionTitle} className={inputClass} />
          </Field>
        </div>
      </FieldSet>
      <FieldSet label="Images">
        <ImageUploader
          name="images"
          folder="swati-portfolio/exhibitions"
          initial={exhibition?.images ?? []}
          multiple
        />
      </FieldSet>
      <FieldSet label="Artworks shown at this exhibition">
        <ArtworkMultiSelect name="artworks" options={artworkOptions} initialSelectedIds={initialSelectedIds} />
      </FieldSet>
      <Field label="Status">
        <Select name="status" defaultValue={exhibition?.status ?? "hidden"}>
          <option value="hidden">Hidden</option>
          <option value="published">Published</option>
        </Select>
      </Field>

      <div className="flex gap-3">
        <button type="submit" className={buttonClass}>
          Save
        </button>
        <Link href="/admin/exhibitions" className={secondaryButtonClass}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
