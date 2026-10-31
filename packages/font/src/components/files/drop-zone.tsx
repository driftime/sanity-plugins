import { BinaryDocumentIcon } from "@sanity/icons/BinaryDocument";
import { UploadIcon } from "@sanity/icons/Upload";
import { Button, Card, Flex, Text } from "@sanity/ui";
import type { ComponentProps, DragEvent } from "react";
import { useRef, useState } from "react";

export type DropZoneProps = Omit<ComponentProps<typeof Card>, "children" | "onDrop"> & {
  readOnly: boolean | undefined;
  onFiles: (files: File[]) => void;
};

export function DropZone({ readOnly, onFiles, ...props }: DropZoneProps) {
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (readOnly === true) return;

    event.preventDefault();
    setDragging(true);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);

    if (readOnly !== true) onFiles([...event.dataTransfer.files]);
  }

  return (
    <Card
      tone={readOnly === true ? "transparent" : "inherit"}
      border
      paddingX={3}
      paddingY={2}
      radius={2}
      onDragOver={handleDragOver}
      onDragLeave={() => {
        setDragging(false);
      }}
      onDrop={handleDrop}
      {...props}
    >
      <Flex align="center" gap={4} justify="space-between">
        <Flex flex={1} align="center" gap={3} paddingLeft={1}>
          <Text size={1} muted>
            <BinaryDocumentIcon />
          </Text>
          <Text size={1} muted>
            {dragging ? "Drop to upload files" : "Drag WOFF2 or WOFF files here"}
          </Text>
        </Flex>
        <Button
          type="button"
          mode="bleed"
          icon={UploadIcon}
          text="Upload"
          disabled={readOnly}
          onClick={() => {
            input.current?.click();
          }}
        />
        <input
          ref={input}
          type="file"
          accept=".woff2,.woff"
          multiple
          hidden
          onChange={(event) => {
            onFiles([...(event.currentTarget.files ?? [])]);
            event.currentTarget.value = "";
          }}
        />
      </Flex>
    </Card>
  );
}
