import React from "react";
import { Box, Button, Link, Paper, Stack, Typography } from "@mui/material";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import VideocamOutlinedIcon from "@mui/icons-material/VideocamOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import type { FieldMediaConfig } from "./field-records";
import { useI18n } from "../../i18n/useI18n";
import { fieldContent } from "./field-localization";
import { ax, tint } from "../../theme";

interface FieldMediaProps { media?: FieldMediaConfig; }
const isValidYouTubeId = (value: string | undefined): value is string => Boolean(value && /^[a-zA-Z0-9_-]{11}$/.test(value));

export const FieldMedia: React.FC<FieldMediaProps> = ({ media }) => {
  const { messages } = useI18n();
  const [isPlaying, setIsPlaying] = React.useState(false);
  if (!media) return null;
  const hasVideo = media.status === "available" && isValidYouTubeId(media.youtubeId);
  if (!hasVideo) return <Paper elevation={0} sx={{ minHeight: 240, p: { xs: 3, sm: 4 }, borderRadius: 3, border: "1px dashed", borderColor: ax.borderStrong, bgcolor: ax.bgAlt, display: "grid", alignContent: "center" }}><Stack spacing={2} alignItems="flex-start"><ScheduleOutlinedIcon aria-hidden="true" sx={{ color: ax.textMuted, fontSize: 32 }} /><Typography variant="overline" sx={{ color: ax.textMuted, fontWeight: 800 }}>{fieldContent(messages, "field.media.preparing", "Vídeo em preparação")}</Typography><Typography component="h3" variant="h5" sx={{ fontWeight: 750, color: ax.text }}>{media.title}</Typography><Typography sx={{ color: ax.textMuted, lineHeight: 1.65 }}>{media.description}</Typography><Typography variant="caption" sx={{ color: ax.textMuted }}>{media.credit}</Typography></Stack></Paper>;
  const youtubeUrl = `https://www.youtube.com/watch?v=${media.youtubeId}`;
  const embedUrl = `https://www.youtube-nocookie.com/embed/${media.youtubeId}?autoplay=1&rel=0`;
  const thumbnailUrl = `https://i.ytimg.com/vi/${media.youtubeId}/maxresdefault.jpg`;
  const playAria = messages.field.localized.mediaPlayAria.replace("{title}", media.title);
  return <Box><Box sx={{ position: "relative", aspectRatio: "16 / 9", overflow: "hidden", borderRadius: 3, bgcolor: ax.inverseBg }}>{isPlaying ? <Box component="iframe" src={embedUrl} title={media.title} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen sx={{ width: "100%", height: "100%", border: 0 }} /> : <Button type="button" onClick={() => setIsPlaying(true)} aria-label={playAria} sx={{ position: "absolute", inset: 0, p: 0, display: "block", borderRadius: 0, overflow: "hidden", color: ax.inverseText, textAlign: "left" }}><Box component="img" src={thumbnailUrl} alt="" width={1280} height={720} loading="lazy" sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block", opacity: 0.82 }} /><Box aria-hidden="true" sx={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, transparent 35%, ${tint(ax.inverseBg, 88)} 100%)` }} /><Box sx={{ position: "absolute", left: { xs: 20, sm: 28 }, right: 20, bottom: { xs: 18, sm: 26 }, display: "flex", alignItems: "center", gap: 2 }}><Box aria-hidden="true" sx={{ width: 56, height: 56, borderRadius: "50%", bgcolor: ax.inverseText, color: ax.inverseBg, display: "grid", placeItems: "center", flexShrink: 0 }}><PlayArrowRoundedIcon sx={{ fontSize: 34 }} /></Box><Box sx={{ minWidth: 0 }}><Typography variant="overline" sx={{ color: ax.inverseMuted, fontWeight: 750 }}>{messages.field.localized.mediaPlay}</Typography><Typography sx={{ color: ax.inverseText, fontWeight: 750 }}>{media.title}</Typography></Box></Box></Button>}</Box><Stack spacing={1.25} sx={{ mt: 2.5 }}><Stack direction="row" spacing={1} alignItems="center"><VideocamOutlinedIcon aria-hidden="true" sx={{ color: ax.textMuted, fontSize: 20 }} /><Typography variant="caption" sx={{ color: ax.textMuted, fontWeight: 700 }}>{media.credit}</Typography></Stack><Typography variant="body2" sx={{ color: ax.textMuted, lineHeight: 1.65 }}>{media.description}</Typography><Typography variant="caption" sx={{ color: ax.textMuted }}>{messages.field.localized.mediaConsent}</Typography><Link href={youtubeUrl} target="_blank" rel="noreferrer" sx={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: 0.75, color: ax.limeText, fontWeight: 750 }}>{fieldContent(messages, "field.media.youtube", "Abrir no YouTube")}<OpenInNewRoundedIcon aria-hidden="true" sx={{ fontSize: 17 }} /></Link></Stack></Box>;
};

export default FieldMedia;
