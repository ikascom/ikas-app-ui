"use client"

import * as React from "react"

import { inkOn } from "@/lib/store-color"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ColorPicker } from "@/components/ikas/color-picker"
import { EditorLayout } from "@/components/ikas/editor-layout"

export default function EditorLayoutAnnouncement() {
  const [text, setText] = React.useState("Bugün verilen siparişler yarın kargoda")
  const [color, setColor] = React.useState("#0f766e")

  return (
    <EditorLayout
      className="w-full max-w-4xl"
      preview={
        <div className="light overflow-hidden rounded-xl border bg-card text-card-foreground">
          <p className="px-4 py-2.5 text-center text-sm font-medium" style={{ backgroundColor: color, color: inkOn(color) }}>
            {text || "Duyuru metni"}
          </p>
          <div aria-hidden className="grid grid-cols-3 gap-3 p-4">
            {[0, 1, 2].map((index) => (
              <span key={index} className="h-32 rounded-md bg-foreground/[0.06]" />
            ))}
          </div>
        </div>
      }
    >
      <Card>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="bar-text">Duyuru metni</FieldLabel>
              <Input id="bar-text" value={text} onChange={(event) => setText(event.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="bar-color">Zemin rengi</FieldLabel>
              <ColorPicker id="bar-color" label="Zemin rengi" value={color} onValueChange={setColor} />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>
    </EditorLayout>
  )
}
