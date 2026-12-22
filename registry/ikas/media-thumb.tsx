"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { ImageIcon } from "lucide-react"

import { cn } from "@/lib/utils"

const mediaThumbVariants = cva(
  "relative flex shrink-0 items-center justify-center overflow-hidden border bg-muted text-icon [&_svg]:shrink-0",
  {
    variants: {
      size: {
        /** 32px: chips and picked rows. */
        sm: "size-8 rounded-md [&_svg:not([class*='size-'])]:size-4",
        /** 36px: list rows. */
        default: "size-9 rounded-md [&_svg:not([class*='size-'])]:size-4",
        /** 56px: the record a panel is about. */
        lg: "size-14 rounded-lg [&_svg:not([class*='size-'])]:size-5",
        /** Fills its parent; set the size or aspect ratio there or with `className`. */
        fill: "size-full rounded-lg [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: { size: "default" },
  }
)

type MediaThumbProps = Omit<React.ComponentProps<"span">, "children"> &
  VariantProps<typeof mediaThumbVariants> & {
    /** Image URL. Without it, or when it fails to load, the neutral area with an icon shows. */
    src?: string | null
    /** What the image shows. Leave empty when the name is written next to it. */
    alt?: string
    /** `contain` for product shots on white, `cover` for photos. */
    fit?: "contain" | "cover"
    /** Icon or element shown instead of the image. */
    children?: React.ReactNode
  }

/** Product image in a list or panel, with a neutral area for records that have none. */
function MediaThumb({ src, alt = "", fit = "cover", size, className, children, ...props }: MediaThumbProps) {
  // Keyed by URL, so a new image gets its own chance after a failed one.
  const [failed, setFailed] = React.useState<string | null>(null)
  const shown = src && failed !== src ? src : null
  // An image that failed before hydration never fires onError in React; read its state on mount instead.
  const check = React.useCallback((node: HTMLImageElement | null) => {
    if (node?.complete && node.naturalWidth === 0) setFailed(node.getAttribute("src"))
  }, [])

  return (
    <span data-slot="media-thumb" className={cn(mediaThumbVariants({ size }), className)} {...props}>
      {shown ? (
        // A plain img: the component also runs in apps that do not use next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={check} src={shown} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(shown)} className={cn("size-full", fit === "cover" ? "object-cover" : "object-contain")} />
      ) : (
        <>
          <span aria-hidden className="contents">
            {children ?? <ImageIcon />}
          </span>
          {alt && <span className="sr-only">{alt}</span>}
        </>
      )}
    </span>
  )
}

export { MediaThumb, mediaThumbVariants, type MediaThumbProps }
