// src/components/forms/CarMakeModelFields.tsx
// Make and model picked from the car catalogue, so names stay consistent.
// "Other" opens a text box for a car that isn't listed, and a saved name that isn't in
// the list (an older car) shows as "Other" with its name kept, so nothing is lost.
// Changing the make must clear the model: the parent's onMakeChange does that.
"use client";

import { useState } from "react";
import type { Icon } from "@phosphor-icons/react";
import SelectField from "@/components/forms/SelectField";
import TextField from "@/components/forms/TextField";
import { CAR_CATALOG, CAR_MAKES, modelsFor } from "@/lib/fleet/car-catalog";

const OTHER = "__other__";
const MAKE_OPTIONS = [...CAR_MAKES.map((m) => ({ value: m, label: m })), { value: OTHER, label: "Other (not listed)" }];

interface Props {
  make: string;
  model: string;
  onMakeChange: (make: string) => void;
  onModelChange: (model: string) => void;
  makeIcon?: Icon;
  modelIcon?: Icon;
  makeError?: string;
  modelError?: string;
  autoFocus?: boolean;
}

export default function CarMakeModelFields({
  make,
  model,
  onMakeChange,
  onModelChange,
  makeIcon,
  modelIcon,
  makeError,
  modelError,
  autoFocus,
}: Props) {
  const listedMake = Object.prototype.hasOwnProperty.call(CAR_CATALOG, make);
  const models = listedMake ? modelsFor(make) : [];
  // "Other" is on when chosen, or when a saved name isn't in the list.
  const [chosenOtherMake, setOtherMake] = useState(false);
  const [chosenOtherModel, setOtherModel] = useState(false);
  const otherMake = chosenOtherMake || (Boolean(make) && !listedMake);
  const typingModel = otherMake || chosenOtherModel || (Boolean(model) && !models.includes(model));

  const pickMake = (value: string) => {
    const other = value === OTHER;
    setOtherMake(other);
    setOtherModel(false);
    onMakeChange(other ? "" : value);
  };

  const pickModel = (value: string) => {
    const other = value === OTHER;
    setOtherModel(other);
    onModelChange(other ? "" : value);
  };

  return (
    <>
      <div className="space-y-2">
        <SelectField
          label="Make"
          icon={makeIcon}
          options={MAKE_OPTIONS}
          placeholder="Choose the make"
          value={otherMake ? OTHER : make}
          onChange={(e) => pickMake(e.target.value)}
          error={otherMake ? undefined : makeError}
          autoFocus={autoFocus}
          required
        />
        {otherMake && (
          <TextField
            label="Make name"
            value={make}
            onChange={(e) => onMakeChange(e.target.value)}
            maxLength={100}
            placeholder="Type the make"
            error={makeError}
            required
          />
        )}
      </div>
      <div className="space-y-2">
        {otherMake ? (
          <TextField
            label="Model"
            icon={modelIcon}
            value={model}
            onChange={(e) => onModelChange(e.target.value)}
            maxLength={100}
            placeholder="Type the model"
            error={modelError}
            required
          />
        ) : (
          <>
            <SelectField
              label="Model"
              icon={modelIcon}
              options={[...models.map((m) => ({ value: m, label: m })), { value: OTHER, label: "Other (not listed)" }]}
              placeholder={make ? "Choose the model" : "Choose the make first"}
              value={typingModel ? OTHER : model}
              onChange={(e) => pickModel(e.target.value)}
              disabled={!make}
              error={typingModel ? undefined : modelError}
              required
            />
            {typingModel && (
              <TextField
                label="Model name"
                value={model}
                onChange={(e) => onModelChange(e.target.value)}
                maxLength={100}
                placeholder="Type the model"
                error={modelError}
                required
              />
            )}
          </>
        )}
      </div>
    </>
  );
}
