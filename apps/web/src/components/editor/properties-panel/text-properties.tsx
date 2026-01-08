import { Textarea } from "@/components/ui/textarea";
import { FontPicker } from "@/components/ui/font-picker";
import { FontFamily } from "@/constants/font-constants";
import { TextElement } from "@/types/timeline";
import { useTimelineStore } from "@/stores/timeline-store";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { PanelBaseView } from "@/components/editor/panel-base-view";
import {
  TEXT_PROPERTIES_TABS,
  isTextPropertiesTab,
  useTextPropertiesStore,
} from "@/stores/text-properties-store";
import {
  PropertyItem,
  PropertyItemLabel,
  PropertyItemValue,
} from "./property-item";
import { ColorPicker } from "@/components/ui/color-picker";
import { cn, uppercase } from "@/lib/utils";
import { Grid2x2 } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function TextProperties({
  element,
  trackId,
}: {
  element: TextElement;
  trackId: string;
}) {
  const { updateTextElement } = useTimelineStore();
  const { activeTab, setActiveTab } = useTextPropertiesStore();
  const containerRef = useRef<HTMLDivElement>(null);

  // Local state for input values to allow temporary empty/invalid states
  const [fontSizeInput, setFontSizeInput] = useState(
    element.fontSize.toString()
  );
  const [opacityInput, setOpacityInput] = useState(
    Math.round(element.opacity * 100).toString()
  );

  // Transform inputs (string states allow temporary empty/invalid UI states)
  const [posXInput, setPosXInput] = useState(Math.round(element.x).toString());
  const [posYInput, setPosYInput] = useState(Math.round(element.y).toString());
  const [rotationInput, setRotationInput] = useState(
    Math.round(element.rotation).toString()
  );
  const [scaleXInput, setScaleXInput] = useState(
    Math.round((element.scaleX ?? 1) * 100).toString()
  );
  const [scaleYInput, setScaleYInput] = useState(
    Math.round((element.scaleY ?? 1) * 100).toString()
  );

  // Keep transform inputs in sync when selection changes (element prop updates)
  useEffect(() => {
    setPosXInput(Math.round(element.x).toString());
    setPosYInput(Math.round(element.y).toString());
    setRotationInput(Math.round(element.rotation).toString());
    setScaleXInput(
      Math.round(((element.scaleX ?? 1) as number) * 100).toString()
    );
    setScaleYInput(
      Math.round(((element.scaleY ?? 1) as number) * 100).toString()
    );
  }, [element.x, element.y, element.rotation, element.scaleX, element.scaleY]);

  // Track the last selected color for toggling
  const lastSelectedColor = useRef("#000000");

  const parseAndValidateNumber = (
    value: string,
    min: number,
    max: number,
    fallback: number
  ): number => {
    const parsed = parseInt(value, 10);
    if (isNaN(parsed)) return fallback;
    return Math.max(min, Math.min(max, parsed));
  };

  const handleFontSizeChange = (value: string) => {
    setFontSizeInput(value);

    if (value.trim() !== "") {
      const fontSize = parseAndValidateNumber(value, 8, 300, element.fontSize);
      updateTextElement(trackId, element.id, { fontSize });
    }
  };

  const handleFontSizeBlur = () => {
    const fontSize = parseAndValidateNumber(
      fontSizeInput,
      8,
      300,
      element.fontSize
    );
    setFontSizeInput(fontSize.toString());
    updateTextElement(trackId, element.id, { fontSize });
  };

  const handleOpacityChange = (value: string) => {
    setOpacityInput(value);

    if (value.trim() !== "") {
      const opacityPercent = parseAndValidateNumber(
        value,
        0,
        100,
        Math.round(element.opacity * 100)
      );
      updateTextElement(trackId, element.id, { opacity: opacityPercent / 100 });
    }
  };

  const handleOpacityBlur = () => {
    const opacityPercent = parseAndValidateNumber(
      opacityInput,
      0,
      100,
      Math.round(element.opacity * 100)
    );
    setOpacityInput(opacityPercent.toString());
    updateTextElement(trackId, element.id, { opacity: opacityPercent / 100 });
  };

  const handlePosXChange = (value: string) => {
    setPosXInput(value);
    if (value.trim() !== "") {
      const x = parseAndValidateNumber(value, -100_000, 100_000, element.x);
      updateTextElement(trackId, element.id, { x });
    }
  };

  const handlePosXBlur = () => {
    const x = parseAndValidateNumber(posXInput, -100_000, 100_000, element.x);
    setPosXInput(Math.round(x).toString());
    updateTextElement(trackId, element.id, { x });
  };

  const handlePosYChange = (value: string) => {
    setPosYInput(value);
    if (value.trim() !== "") {
      const y = parseAndValidateNumber(value, -100_000, 100_000, element.y);
      updateTextElement(trackId, element.id, { y });
    }
  };

  const handlePosYBlur = () => {
    const y = parseAndValidateNumber(posYInput, -100_000, 100_000, element.y);
    setPosYInput(Math.round(y).toString());
    updateTextElement(trackId, element.id, { y });
  };

  const handleRotationChange = (value: string) => {
    setRotationInput(value);
    if (value.trim() !== "") {
      const rotation = parseAndValidateNumber(
        value,
        -3600,
        3600,
        element.rotation
      );
      updateTextElement(trackId, element.id, { rotation });
    }
  };

  const handleRotationBlur = () => {
    const rotation = parseAndValidateNumber(
      rotationInput,
      -3600,
      3600,
      element.rotation
    );
    setRotationInput(Math.round(rotation).toString());
    updateTextElement(trackId, element.id, { rotation });
  };

  const handleScaleXChange = (value: string) => {
    setScaleXInput(value);
    if (value.trim() !== "") {
      const scaleXPct = parseAndValidateNumber(
        value,
        5,
        1000,
        Math.round((element.scaleX ?? 1) * 100)
      );
      updateTextElement(trackId, element.id, { scaleX: scaleXPct / 100 });
    }
  };

  const handleScaleXBlur = () => {
    const scaleXPct = parseAndValidateNumber(
      scaleXInput,
      5,
      1000,
      Math.round((element.scaleX ?? 1) * 100)
    );
    setScaleXInput(Math.round(scaleXPct).toString());
    updateTextElement(trackId, element.id, { scaleX: scaleXPct / 100 });
  };

  const handleScaleYChange = (value: string) => {
    setScaleYInput(value);
    if (value.trim() !== "") {
      const scaleYPct = parseAndValidateNumber(
        value,
        5,
        1000,
        Math.round((element.scaleY ?? 1) * 100)
      );
      updateTextElement(trackId, element.id, { scaleY: scaleYPct / 100 });
    }
  };

  const handleScaleYBlur = () => {
    const scaleYPct = parseAndValidateNumber(
      scaleYInput,
      5,
      1000,
      Math.round((element.scaleY ?? 1) * 100)
    );
    setScaleYInput(Math.round(scaleYPct).toString());
    updateTextElement(trackId, element.id, { scaleY: scaleYPct / 100 });
  };

  const handleResetTransform = () => {
    updateTextElement(trackId, element.id, {
      x: 0,
      y: 0,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    });
    setPosXInput("0");
    setPosYInput("0");
    setRotationInput("0");
    setScaleXInput("100");
    setScaleYInput("100");
  };

  const handleResetRotation = () => {
    updateTextElement(trackId, element.id, { rotation: 0 });
    setRotationInput("0");
  };

  const handleResetScale = () => {
    updateTextElement(trackId, element.id, { scaleX: 1, scaleY: 1 });
    setScaleXInput("100");
    setScaleYInput("100");
  };

  // Update last selected color when a new color is picked
  const handleColorChange = (color: string) => {
    if (color !== "transparent") {
      lastSelectedColor.current = color;
    }
    updateTextElement(trackId, element.id, { backgroundColor: color });
  };

  // Toggle between transparent and last selected color
  const handleTransparentToggle = (isTransparent: boolean) => {
    const newColor = isTransparent ? "transparent" : lastSelectedColor.current;
    updateTextElement(trackId, element.id, { backgroundColor: newColor });
  };

  return (
    <PanelBaseView
      defaultTab="transform"
      value={activeTab}
      onValueChange={(v) => {
        if (isTextPropertiesTab(v)) setActiveTab(v);
      }}
      ref={containerRef}
      tabs={TEXT_PROPERTIES_TABS.map((t) => ({
        value: t.value,
        label: t.label,
        content:
          t.value === "transform" ? (
            <div className="space-y-6">
              <PropertyItem direction="column">
                <div className="flex items-center justify-between">
                  <PropertyItemLabel>Position</PropertyItemLabel>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => {
                      updateTextElement(trackId, element.id, { x: 0, y: 0 });
                      setPosXInput("0");
                      setPosYInput("0");
                    }}
                  >
                    Reset
                  </Button>
                </div>
                <PropertyItemValue>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-5 text-xs text-muted-foreground">X</div>
                      <Input
                        type="number"
                        value={posXInput}
                        onChange={(e) => handlePosXChange(e.target.value)}
                        onBlur={handlePosXBlur}
                        className="h-7 px-2 !text-xs rounded-sm text-center bg-panel-accent
               [appearance:textfield]
               [&::-webkit-outer-spin-button]:appearance-none
               [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-5 text-xs text-muted-foreground">Y</div>
                      <Input
                        type="number"
                        value={posYInput}
                        onChange={(e) => handlePosYChange(e.target.value)}
                        onBlur={handlePosYBlur}
                        className="h-7 px-2 !text-xs rounded-sm text-center bg-panel-accent
               [appearance:textfield]
               [&::-webkit-outer-spin-button]:appearance-none
               [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                  </div>
                </PropertyItemValue>
              </PropertyItem>

              <PropertyItem direction="column">
                <div className="flex items-center justify-between">
                  <PropertyItemLabel>Rotation</PropertyItemLabel>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={handleResetRotation}
                  >
                    Reset
                  </Button>
                </div>
                <PropertyItemValue>
                  <div className="flex items-center gap-2">
                    <Slider
                      value={[element.rotation ?? 0]}
                      min={-180}
                      max={180}
                      step={1}
                      onValueChange={([value]) => {
                        updateTextElement(trackId, element.id, {
                          rotation: value,
                        });
                        setRotationInput(value.toString());
                      }}
                      className="w-full"
                    />
                    <Input
                      type="number"
                      value={rotationInput}
                      min={-3600}
                      max={3600}
                      onChange={(e) => handleRotationChange(e.target.value)}
                      onBlur={handleRotationBlur}
                      className="w-12 !text-xs h-7 rounded-sm text-center bg-panel-accent
               [appearance:textfield]
               [&::-webkit-outer-spin-button]:appearance-none
               [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                </PropertyItemValue>
              </PropertyItem>

              <PropertyItem direction="column">
                <div className="flex items-center justify-between">
                  <PropertyItemLabel>Scale</PropertyItemLabel>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={handleResetScale}
                  >
                    Reset
                  </Button>
                </div>
                <PropertyItemValue>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-5 text-xs text-muted-foreground">X</div>
                      <Input
                        type="number"
                        value={scaleXInput}
                        min={5}
                        max={1000}
                        onChange={(e) => handleScaleXChange(e.target.value)}
                        onBlur={handleScaleXBlur}
                        className="h-7 px-2 !text-xs rounded-sm text-center bg-panel-accent
               [appearance:textfield]
               [&::-webkit-outer-spin-button]:appearance-none
               [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <div className="text-xs text-muted-foreground">%</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-5 text-xs text-muted-foreground">Y</div>
                      <Input
                        type="number"
                        value={scaleYInput}
                        min={5}
                        max={1000}
                        onChange={(e) => handleScaleYChange(e.target.value)}
                        onBlur={handleScaleYBlur}
                        className="h-7 px-2 !text-xs rounded-sm text-center bg-panel-accent
               [appearance:textfield]
               [&::-webkit-outer-spin-button]:appearance-none
               [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <div className="text-xs text-muted-foreground">%</div>
                    </div>
                  </div>

                  <div className="mt-2 space-y-2">
                    <div className="text-xs text-muted-foreground">Scale X</div>
                    <Slider
                      value={[(element.scaleX ?? 1) * 100]}
                      min={5}
                      max={300}
                      step={1}
                      onValueChange={([value]) => {
                        updateTextElement(trackId, element.id, {
                          scaleX: value / 100,
                        });
                        setScaleXInput(value.toString());
                      }}
                      className="w-full"
                    />
                    <div className="text-xs text-muted-foreground">Scale Y</div>
                    <Slider
                      value={[(element.scaleY ?? 1) * 100]}
                      min={5}
                      max={300}
                      step={1}
                      onValueChange={([value]) => {
                        updateTextElement(trackId, element.id, {
                          scaleY: value / 100,
                        });
                        setScaleYInput(value.toString());
                      }}
                      className="w-full"
                    />
                  </div>
                </PropertyItemValue>
              </PropertyItem>

              <PropertyItem direction="column">
                <PropertyItemLabel>Transform</PropertyItemLabel>
                <PropertyItemValue>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-full"
                    onClick={handleResetTransform}
                  >
                    Reset all
                  </Button>
                </PropertyItemValue>
              </PropertyItem>
            </div>
          ) : (
            <div className="space-y-6">
              <Textarea
                placeholder="Name"
                defaultValue={element.content}
                className="min-h-18 resize-none bg-panel-accent"
                onChange={(e) =>
                  updateTextElement(trackId, element.id, {
                    content: e.target.value,
                  })
                }
              />
              <PropertyItem direction="column">
                <PropertyItemLabel>Font</PropertyItemLabel>
                <PropertyItemValue>
                  <FontPicker
                    defaultValue={element.fontFamily}
                    onValueChange={(value: FontFamily) =>
                      updateTextElement(trackId, element.id, {
                        fontFamily: value,
                      })
                    }
                  />
                </PropertyItemValue>
              </PropertyItem>
              <PropertyItem direction="column">
                <PropertyItemLabel>Style</PropertyItemLabel>
                <PropertyItemValue>
                  <div className="flex items-center gap-2">
                    <Button
                      variant={
                        element.fontWeight === "bold" ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() =>
                        updateTextElement(trackId, element.id, {
                          fontWeight:
                            element.fontWeight === "bold" ? "normal" : "bold",
                        })
                      }
                      className="h-8 px-3 font-bold"
                    >
                      B
                    </Button>
                    <Button
                      variant={
                        element.fontStyle === "italic" ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() =>
                        updateTextElement(trackId, element.id, {
                          fontStyle:
                            element.fontStyle === "italic"
                              ? "normal"
                              : "italic",
                        })
                      }
                      className="h-8 px-3 italic"
                    >
                      I
                    </Button>
                    <Button
                      variant={
                        element.textDecoration === "underline"
                          ? "default"
                          : "outline"
                      }
                      size="sm"
                      onClick={() =>
                        updateTextElement(trackId, element.id, {
                          textDecoration:
                            element.textDecoration === "underline"
                              ? "none"
                              : "underline",
                        })
                      }
                      className="h-8 px-3 underline"
                    >
                      U
                    </Button>
                    <Button
                      variant={
                        element.textDecoration === "line-through"
                          ? "default"
                          : "outline"
                      }
                      size="sm"
                      onClick={() =>
                        updateTextElement(trackId, element.id, {
                          textDecoration:
                            element.textDecoration === "line-through"
                              ? "none"
                              : "line-through",
                        })
                      }
                      className="h-8 px-3 line-through"
                    >
                      S
                    </Button>
                  </div>
                </PropertyItemValue>
              </PropertyItem>
              <PropertyItem direction="column">
                <PropertyItemLabel>Font size</PropertyItemLabel>
                <PropertyItemValue>
                  <div className="flex items-center gap-2">
                    <Slider
                      value={[element.fontSize]}
                      min={8}
                      max={300}
                      step={1}
                      onValueChange={([value]) => {
                        updateTextElement(trackId, element.id, {
                          fontSize: value,
                        });
                        setFontSizeInput(value.toString());
                      }}
                      className="w-full"
                    />
                    <Input
                      type="number"
                      value={fontSizeInput}
                      min={8}
                      max={300}
                      onChange={(e) => handleFontSizeChange(e.target.value)}
                      onBlur={handleFontSizeBlur}
                      className="w-12 px-2 !text-xs h-7 rounded-sm text-center bg-panel-accent
               [appearance:textfield]
               [&::-webkit-outer-spin-button]:appearance-none
               [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                </PropertyItemValue>
              </PropertyItem>
              <PropertyItem direction="column">
                <PropertyItemLabel>Color</PropertyItemLabel>
                <PropertyItemValue>
                  <ColorPicker
                    value={uppercase(
                      (element.color || "FFFFFF").replace("#", "")
                    )}
                    onChange={(color) => {
                      updateTextElement(trackId, element.id, {
                        color: `#${color}`,
                      });
                    }}
                    containerRef={containerRef}
                  />
                </PropertyItemValue>
              </PropertyItem>
              <PropertyItem direction="column">
                <PropertyItemLabel>Opacity</PropertyItemLabel>
                <PropertyItemValue>
                  <div className="flex items-center gap-2">
                    <Slider
                      value={[element.opacity * 100]}
                      min={0}
                      max={100}
                      step={1}
                      onValueChange={([value]) => {
                        updateTextElement(trackId, element.id, {
                          opacity: value / 100,
                        });
                        setOpacityInput(value.toString());
                      }}
                      className="w-full"
                    />
                    <Input
                      type="number"
                      value={opacityInput}
                      min={0}
                      max={100}
                      onChange={(e) => handleOpacityChange(e.target.value)}
                      onBlur={handleOpacityBlur}
                      className="w-12 !text-xs h-7 rounded-sm text-center bg-panel-accent
               [appearance:textfield]
               [&::-webkit-outer-spin-button]:appearance-none
               [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                </PropertyItemValue>
              </PropertyItem>
              <PropertyItem direction="column">
                <PropertyItemLabel>Background</PropertyItemLabel>
                <PropertyItemValue>
                  <div className="flex items-center gap-2">
                    <ColorPicker
                      value={uppercase(
                        element.backgroundColor === "transparent"
                          ? lastSelectedColor.current.replace("#", "")
                          : (element.backgroundColor || "#000000").replace(
                              "#",
                              ""
                            )
                      )}
                      onChange={(color) => handleColorChange(`#${color}`)}
                      containerRef={containerRef}
                      className={
                        element.backgroundColor === "transparent"
                          ? "opacity-50 pointer-events-none"
                          : ""
                      }
                    />

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() =>
                            handleTransparentToggle(
                              element.backgroundColor !== "transparent"
                            )
                          }
                          className="size-9 rounded-full bg-panel-accent p-0 overflow-hidden"
                        >
                          <Grid2x2
                            className={cn(
                              "text-foreground",
                              element.backgroundColor === "transparent" &&
                                "text-primary"
                            )}
                          />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Transparent background</TooltipContent>
                    </Tooltip>
                  </div>
                </PropertyItemValue>
              </PropertyItem>
            </div>
          ),
      }))}
    />
  );
}
