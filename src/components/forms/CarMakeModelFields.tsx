// src/components/forms/CarMakeModelFields.tsx
// Make and model picked from the car catalogue, so names stay consistent.
// "Other" opens a text box for a car that isn't listed, and a saved name that isn't in
// the list (an older car) shows as "Other" with its name kept, so nothing is lost.
// Changing the make must clear the model: the parent's onMakeChange does that.
"use client";

import { useState } from "react";
import type { Icon } from "@phosphor-icons/react";
import SearchSelectField, { type SearchSelectOption } from "@/components/forms/SearchSelectField";
import TextField from "@/components/forms/TextField";
import CarBrandLogo from "@/components/fleet/CarBrandLogo";
import { CAR_CATALOG, CAR_MAKES, modelsFor } from "@/lib/fleet/car-catalog";

const OTHER = "__other__";
// The makes most agencies here run, shown first when the list opens.
const POPULAR_MAKES = [
  "Toyota",
  "Nissan",
  "Mazda",
  "Subaru",
  "Honda",
  "Mitsubishi",
  "Mercedes-Benz",
  "Volkswagen",
  "Suzuki",
  "Isuzu",
].filter((m) => CAR_MAKES.includes(m));

const makeOption = (make: string, group: string): SearchSelectOption => ({
  value: make,
  label: make,
  group,
  leading: <CarBrandLogo make={make} />,
});

const OTHER_OPTION: SearchSelectOption = { value: OTHER, label: "Other (not listed)", always: true };

const MAKE_OPTIONS: SearchSelectOption[] = [
  ...POPULAR_MAKES.map((m) => makeOption(m, "Popular")),
  ...CAR_MAKES.map((m) => makeOption(m, "All makes")),
  OTHER_OPTION,
];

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
        <SearchSelectField
          label="Make"
          icon={makeIcon}
          options={MAKE_OPTIONS}
          placeholder="Choose the make"
          value={otherMake ? OTHER : make}
          onChange={pickMake}
          error={otherMake ? undefined : makeError}
          noMatchText="No make matches"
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
            <SearchSelectField
              label="Model"
              icon={modelIcon}
              options={[...models.map((m) => ({ value: m, label: m })), OTHER_OPTION]}
              placeholder={make ? "Choose the model" : "Choose the make first"}
              value={typingModel ? OTHER : model}
              onChange={pickModel}
              disabled={!make}
              error={typingModel ? undefined : modelError}
              noMatchText={`No ${make} model matches`}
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
