import type { ReactNode } from "react";
import { INK, PAPER } from "@/styles/theme.constants";
import type { Piece } from "./turncoat.utils";

/** Common foot of the pieces. */
const FOOT = <path d="M10,40h25v-4h-25z" />;

/** Solid silhouettes on a 45 × 45 area; details are cut out in the paper colour. */
const SHAPES: Readonly<Record<Piece, ReactNode>> = {
  king: (
    <>
      {FOOT}
      <path d="M13,34h19c0,-4 7,-7 7,-13c0,-7 -9,-8 -14,-2v-5h4v-4h-4v-5h-5v5h-4v4h4v5c-5,-6 -14,-5 -14,2c0,6 7,9 7,13z" />
      <path d="M22.5,31v-9" stroke={PAPER} strokeWidth="2" />
    </>
  ),
  queen: (
    <>
      {FOOT}
      <path d="M13,34h19l6,-21l-8,9l-3,-13l-4.5,12l-4.5,-12l-3,13l-8,-9z" />
      <circle cx="7" cy="11" r="3" />
      <circle cx="17.5" cy="7" r="3" />
      <circle cx="27.5" cy="7" r="3" />
      <circle cx="38" cy="11" r="3" />
    </>
  ),
  rook: (
    <>
      {FOOT}
      <path d="M13,34h19l-2,-15h3v-12h-5v4h-3v-4h-5v4h-3v-4h-5v12h3z" />
      <path d="M14,18.5h17" stroke={PAPER} strokeWidth="2" />
    </>
  ),
  bishop: (
    <>
      {FOOT}
      <path d="M15,34h15l-2,-5c8,-8 3,-15 -5.5,-20c-8.5,5 -13.5,12 -5.5,20z" />
      <circle cx="22.5" cy="6" r="3" />
      <path d="M22.5,15v10M18,20h9" stroke={PAPER} strokeWidth="2" />
    </>
  ),
  knight: (
    <>
      {FOOT}
      <path d="M13,34h20c2,-13 -1,-25 -14,-26l-2,-4l-3,5c-3,4 -6,9 -7,14l3,4l5,-2l5,-3c0,4 -6,6 -7,12z" />
      <circle cx="16" cy="14" r="1.7" fill={PAPER} />
    </>
  ),
  pawn: (
    <>
      {FOOT}
      <path d="M13,34h19c0,-6 -3,-9 -6,-11h2v-3h-11v3h2c-3,2 -6,5 -6,11z" />
      <circle cx="22.5" cy="14" r="6" />
    </>
  ),
};

/** A chess piece. */
export function PieceArt({ piece }: { piece: Piece }) {
  return (
    <svg viewBox="0 0 45 45" aria-hidden="true" fill={INK}>
      {SHAPES[piece]}
    </svg>
  );
}
