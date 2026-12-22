import { MediaThumb } from "@/components/ikas/media-thumb"

export default function MediaThumbSizes() {
  return (
    <div className="flex items-end gap-4">
      <MediaThumb size="sm" alt="Ürün görseli yok" />
      <MediaThumb alt="Ürün görseli yok" />
      <MediaThumb size="lg" alt="Ürün görseli yok" />
      <div className="aspect-[4/5] w-32">
        <MediaThumb size="fill" alt="Ürün görseli yok" />
      </div>
    </div>
  )
}
