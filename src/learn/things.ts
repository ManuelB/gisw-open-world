import type { Point, ZoneId } from '../world/kit';
import checked from './videos.json';

/**
 * Everything that has a learning video. This is the only place with positions: to move a thing, change `at` here.
 * `at`: where it stands, in metres, indoors from the middle of the room. Several places share one video. `r`: how close somebody has to be.
 * `h`: height of the little sign above the floor there. `de`, `en`: ids at YouTube. A new id also goes into videos.json, then run `node scripts/videos.mjs --write`.
 */
export interface Thing { id: string; name: [de: string, en: string]; at: Point[]; r: number; h: number; de?: string; en?: string }
export interface Video { lang: 'de' | 'en'; title: string; channel: string; seconds: number; captions: string[]; notIn?: string[]; ads?: boolean; checked: string }
export const VIDEOS = checked as Record<string, Video>;

export const THINGS: Record<ZoneId, Thing[]> = {
  // For everybody
  campus: [
    { id: 'ginkgo', name: ['Ginkgo', 'Ginkgo tree'], at: [[-117.3, -21], [-113.7, -3.5], [-79.4, -128.4]], r: 3.5, h: 1.6, en: 'CERTLXf5O7g' },
    { id: 'maple', name: ['Ahorn im Herbst', 'Maple in autumn'], at: [[-20, -66], [-21.4, -49.6], [-65, -119.4]], r: 3.5, h: 2.2, de: '6TV_wHAJZZI', en: 'Xk4-6II8l5Q' },
    { id: 'solar', name: ['Solardach', 'Solar roof'], at: [[-65.4, -93]], r: 3.5, h: 2.8, de: 'zHIA9VlBpXI', en: 'xKxrkht7CpY' },
    { id: 'school-bus', name: ['Schulbus', 'School bus'], at: [[-22, -21.5], [-10.6, -23.9]], r: 5.5, h: 3.7, de: '9QS-EOaIDHU', en: 'QX9d9VW1JZM' },
    { id: 'hoop', name: ['Basketballkorb', 'Basketball hoop'], at: [[-27.8, -46.5], [-47.5, -75.4]], r: 4, h: 3.9, en: 'TCO23p23cU4' },
    { id: 'track', name: ['Laufbahn', 'Running track'], at: [[84, -58]], r: 6, h: 2.2, de: 'JUHhVKkXCFs', en: 'c2_aN98p0RM' },
    { id: 'pitch', name: ['Fußballplatz', 'Soccer field'], at: [[-124, -96], [36, -62]], r: 6, h: 2.2, de: 'ta15X1_knKA', en: 'm57cimnJ7fc' },
    { id: 'climbing', name: ['Klettern wie ein Gecko', 'Climb like a gecko'], at: [[-143.1, -85.4], [-160, -102.4]], r: 4, h: 2.4, de: 'l2yEWTb78ks', en: 'YeSuQm7KfaE' },
    { id: 'swings', name: ['Schaukel', 'Swings'], at: [[0.3, -100.8], [-154.9, -116.2]], r: 4, h: 3.1, en: 'JvSClZ3vHOI' },
    { id: 'sandpit', name: ['Sandkasten', 'Sandpit'], at: [[-77.4, 26.6]], r: 4, h: 1.7, de: 'l-vacen9RYE', en: 'KjSJlApx9Uc' },
    { id: 'round-tower', name: ['Runder Treppenturm', 'Round stair tower'], at: [[-114.6, -26.2]], r: 3.5, h: 2.1, de: 'DxTkUT3kxwA', en: 'HFqf6aKdOC0' },
    { id: 'duck', name: ['Riesen-Ente', 'Giant duck'], at: [[5.6, -60.6]], r: 4.5, h: 2.9, de: 'M9jh7Q1sXek', en: 'eQuW8G2QV_Q' },
    { id: 'snowman', name: ['Schneemann', 'Snowman'], at: [[55.6, -170.6]], r: 4.5, h: 3.3, de: 'UwvMtq2c5k4', en: 'fB_CqeQSEnM' },
    { id: 'pool', name: ['Schwimmhalle', 'Swimming pool'], at: [[-88.2, -100]], r: 4, h: 2.4, de: 'Kxj2KbyhgsQ', en: 'kqhoLNUTS8I' },
    { id: 'birds', name: ['Zugvögel', 'Migrating birds'], at: [[-61, -16.5]], r: 3.5, h: 2.4, de: 'KET7QUkJd80', en: 'Q-mMMpl_T80' },
    { id: 'squirrel', name: ['Eichhörnchen', 'Squirrels'], at: [[-8, -60.5], [-128.8, -71.6]], r: 4, h: 1.6, de: 'H_qQnEtKsmg', en: '6ckDOcVvz-k' },
    { id: 'signpost', name: ['Wegweiser in die Welt', 'Signpost to the world'], at: [[-19.5, -142]], r: 4, h: 3.5, de: '3pc5yzr39j4', en: 'ldSG_qVF83M' },
    { id: 'flowers', name: ['Blumen und Bienen', 'Flowers and bees'], at: [[-38, -37.8], [-31.6, -13.6]], r: 3.5, h: 1.6, de: '_3Yw2ReFLvg', en: 'txv2k7OoY7U' },
    { id: 'heat-pump', name: ['Heizen und Kühlen', 'Heating and cooling'], at: [[-92.8, -134.9]], r: 6.5, h: 5.4, de: 'Nq80OG3WN6A', en: 'y_ZGBhy48YI' },
  ],
  // For children from 3 to 6
  kiga: [
    { id: 'kiga-books', name: ['Bücherregal', 'Bookshelf'], at: [[-7.4, -1.2]], r: 1.7, h: 1.55, de: 'IUye4S2TpdY', en: '0HhAVNIIpVo' },
    { id: 'kiga-stage', name: ['Erzähltheater', 'Story theatre'], at: [[-5.2, -5.1]], r: 1.7, h: 1.9, de: 'Wj74dC1sIws', en: '-GpzxiT_rjA' },
    { id: 'kiga-paint', name: ['Maltisch', 'Painting table'], at: [[0.4, -4.1]], r: 1.8, h: 1.35, de: 'JOrco8b8_qs', en: 'DJDBTNbAWOE' },
    { id: 'kiga-zebra', name: ['Schaukelpferd', 'Rocking horse'], at: [[-2.6, -1.2]], r: 1.4, h: 1.6, de: '0vKzRrdlex0', en: 'QJB0nmEjbDY' },
    { id: 'kiga-frog', name: ['Frosch', 'Frog'], at: [[-2.2, -5.9]], r: 1.4, h: 1.45, de: 'VLF-SLXhbaw', en: 'G6gFPwl_lAc' },
    { id: 'kiga-slide', name: ['Rutsche', 'Slide'], at: [[3.6, -4.2]], r: 1.5, h: 1.7, en: 'JvSClZ3vHOI' },
    { id: 'kiga-blocks', name: ['Bauklötze', 'Building blocks'], at: [[3, -5.6]], r: 1.3, h: 1.6, de: 'Wf-dn5_LXAk', en: 'gFVhzg4wsIQ' },
    { id: 'kiga-train', name: ['Eisenbahn', 'Railway'], at: [[2.75, 3.35]], r: 1.4, h: 0.95, de: 'u-dpI05SlUw', en: 'l9NpcJqclSY' },
    { id: 'kiga-kitchen', name: ['Spielküche', 'Play kitchen'], at: [[4.95, 6.1]], r: 1.6, h: 1.95, de: 'Wf-jcBjHjTY', en: 'SR_oi_Y8fD8' },
    { id: 'kiga-boots', name: ['Gummistiefel', 'Rubber boots'], at: [[-4.7, 5.8]], r: 1.7, h: 1.85, de: 'mn4iiiBtKkE', en: 'dLQ0lHpyZd8' },
    { id: 'kiga-hopscotch', name: ['Zahlen zum Hüpfen', 'Hopscotch'], at: [[-2.4, 3.2]], r: 1.4, h: 0.9, de: 'lAkEznfEGA0', en: 'kRiUEr89ep0' },
    { id: 'kiga-plants', name: ['Pflanzen am Fenster', 'Plants at the window'], at: [[7.4, 4.3]], r: 1.6, h: 1.65, de: 'Bibmgk15qk8', en: '-rJdVQNy6TY' },
    { id: 'kiga-ducks', name: ['Enten', 'Ducks'], at: [[6.9, 0]], r: 1.4, h: 0.8, de: 'Fx_jttrxLYM', en: 'H2PWeARLfso' },
    { id: 'kiga-den', name: ['Kuschelhöhle', 'Cosy den'], at: [[7, -3.9]], r: 1.4, h: 1.3, de: 'L91AYbLm_O8', en: 'iPZEwqkY5TQ' },
    { id: 'kiga-friends', name: ['Morgenkreis', 'Morning circle'], at: [[0.6, 1.2]], r: 1.4, h: 0.9, de: 'rvvRz7N5Vgw', en: 'f-YxjLUnnP0' },
  ],
  // For children from 6 to 10
  grund: [
    { id: 'grund-globe', name: ['Globus', 'Globe'], at: [[-7.95, -4.85]], r: 1.5, h: 1.5, de: 'XRBzNZYiZRQ', en: 'l64YwNl1wr0' },
    { id: 'grund-planets', name: ['Planeten', 'Planets'], at: [[-4.7, -0.7]], r: 1.6, h: 2.1, de: 'kQimteYWQGk', en: 'RT4OO0TFLHw' },
    { id: 'grund-butterfly', name: ['Schmetterling', 'Butterfly'], at: [[-6.9, -6.4]], r: 1.5, h: 2.3, de: 'n63cJsLtCy4', en: 'V5RSpMQQOpw' },
    { id: 'grund-screen', name: ['Bildschirm zum Anfassen', 'Touchscreen'], at: [[-4.1, -6.4]], r: 1.6, h: 2.35, de: 'GfzuQfodg1w', en: 'IdWXT391FJE' },
    { id: 'grund-usa', name: ['Karte der USA', 'Map of the USA'], at: [[-0.85, -6.2]], r: 1.7, h: 2.2, de: 'MvUKLW90x9s', en: 'KII69Mw1DPY' },
    { id: 'grund-library', name: ['Bücherei', 'Library'], at: [[5.35, -6.2]], r: 1.8, h: 2.3, de: '883IXyEpSaA', en: 'iXAZZl9Pzvg' },
    { id: 'grund-steps', name: ['Lesetreppe', 'Reading steps'], at: [[6.5, 3.8]], r: 1.7, h: 1.6, de: '7hxwEqGBz8Y', en: 'IFJGr29oWso' },
    { id: 'grund-house', name: ['Lesehaus', 'Reading house'], at: [[3.45, 5.7]], r: 1.6, h: 2.2, de: 'tPEhf8XCMK0', en: '7aaPBp2gw3k' },
    { id: 'grund-words', name: ['der, die, das', 'der, die, das'], at: [[2.95, 0.75]], r: 1.4, h: 1.15, de: '9RPHKf9CSLg' },
    { id: 'grund-seasons', name: ['Jahreszeiten', 'Seasons'], at: [[-0.95, 1.35]], r: 1.6, h: 0.9, de: 'yrhQU6YvjGg', en: 'b25g4nZTHvM' },
    { id: 'grund-pens', name: ['Stifte und Radiergummis', 'Pens and erasers'], at: [[-4.75, 1.45]], r: 1.4, h: 1.3, de: 'ovBNDZnsZHE', en: 'ILNdFbY0Eqk' },
    { id: 'grund-shapes', name: ['Formen und Körper', 'Shapes and solids'], at: [[-7.1, 6]], r: 1.4, h: 1.5, de: 'sT4km1fOJv8', en: 'DkJLbCCI6Zs' },
    { id: 'grund-rainbow', name: ['Regenbogen und Himmel', 'Rainbow and sky'], at: [[-8.6, 0.6]], r: 1.7, h: 1.9, de: 'JZJdtKGe2ss', en: 'ehUIlhKhzDA' },
    { id: 'grund-clock', name: ['Uhr und Kalender', 'Clock and calendar'], at: [[1.9, 6.3]], r: 1.4, h: 2.1, de: '7UbpujW0FB4', en: '1SN1BOpLZAs' },
    { id: 'grund-satchels', name: ['Schulranzen', 'School bags'], at: [[-3.05, 6.2]], r: 1.6, h: 1.75, de: 'PCAXsS1v8e4' },
  ],
  // For pupils from 10 to 18
  ober: [
    { id: 'ober-periodic', name: ['Periodensystem', 'Periodic table'], at: [[4.35, -7.35]], r: 1.8, h: 2.75, de: 'J2KJRRH0E3Y', en: 'fPnwBITSmgU' },
    { id: 'ober-acids', name: ['Säuren und Basen', 'Acids and bases'], at: [[-0.6, -4.75]], r: 1.6, h: 1.5, de: '5c5SrQb2SM4', en: 'DupXDD87oHc' },
    { id: 'ober-plasma', name: ['Plasmakugel', 'Plasma ball'], at: [[-3.05, -4.7]], r: 1.4, h: 1.6, de: 'CNLm3u8Heyg', en: 'tJplytSR-ww' },
    { id: 'ober-burner', name: ['Gasbrenner', 'Gas burner'], at: [[-2.2, -1.75]], r: 1.6, h: 1.6, de: 'l3nI6dGdnXs', en: 'YV8TT9LRBrY' },
    { id: 'ober-microscope', name: ['Mikroskop', 'Microscope'], at: [[2, -1.75], [10, -1]], r: 1.6, h: 1.6, de: 'sr73vof1SD0', en: '4OpBylwH9DU' },
    { id: 'ober-distil', name: ['Destillation', 'Distillation'], at: [[-2.2, 1.85]], r: 1.6, h: 1.85, de: 'W66TqZOi2sc', en: 'jA0PzblYPUM' },
    { id: 'ober-air', name: ['Abzug', 'Fume cupboard'], at: [[-5.35, -6.9]], r: 1.5, h: 2.5, de: 'ySBV5DBap5A' },
    { id: 'ober-minerals', name: ['Mineralien', 'Minerals'], at: [[-10.1, 2.6]], r: 1.6, h: 1.9, de: 'Z0oyT7jP8b0', en: 'PgSRAsgrKmg' },
    { id: 'ober-skeleton', name: ['Skelett', 'Skeleton'], at: [[-9.05, 6.75]], r: 1.6, h: 2.15, de: 'yr942Abe_4o', en: '1Qfmkd6C8u8' },
    { id: 'ober-dna', name: ['DNA-Modell', 'DNA model'], at: [[-5.2, 1.7]], r: 1.5, h: 2.35, de: 'pVVYMsXniT4', en: 'aeAL6xThfL8' },
    { id: 'ober-aquarium', name: ['Aquarium', 'Aquarium'], at: [[-7.94, -0.9]], r: 1.6, h: 0.6, de: '4MqFhRwSnec', en: 'Cd-artSbpXc' },
    { id: 'ober-map', name: ['Europakarte', 'Map of Europe'], at: [[-10.4, -3.85]], r: 1.6, h: 2.3, de: '3pc5yzr39j4', en: 'RSA3feQ9gKk' },
    { id: 'ober-books', name: ['Faust und andere Klassiker', 'Faust and other classics'], at: [[-7.85, -7.3]], r: 1.4, h: 2, de: 'Ft_11W0GGtU', en: 'yGB_K_xlHdI' },
    { id: 'ober-solids', name: ['Mathe-Modelle', 'Models for maths'], at: [[7.5, -1.9]], r: 1.6, h: 1.5, de: 'i3BfeegFl_0', en: 'Pypd_yKGYpA' },
    { id: 'ober-pi', name: ['Die Zahl Pi', 'The number pi'], at: [[9.2, -7.3]], r: 1.6, h: 2.6, de: 'hUYKyzo4owU', en: '9a5vHXsUvUw' },
    { id: 'ober-hamlet', name: ['Bühne', 'Stage'], at: [[6.2, 6.6]], r: 1.5, h: 2, de: 'rh5MUxhUUEE', en: 'QTu39aMg_mU' },
    { id: 'ober-fire', name: ['Feuerlöscher', 'Fire extinguisher'], at: [[1.9, 7.1]], r: 1.6, h: 1.9, de: '3hmYXk4YQ18', en: 'tMDKeBaLWDw' },
    { id: 'ober-plants', name: ['Pflanzen und Licht', 'Plants and light'], at: [[10.2, 1.6]], r: 1.5, h: 1.8, de: 'saAFX-m0PXQ', en: 'eo5XndJaz-Y' },
  ],
  // For everybody
  gym: [
    { id: 'gym-hoop', name: ['Basketballkorb', 'Basketball hoop'], at: [[-11.2, 0], [11.2, 0]], r: 2.2, h: 3.9, en: 'TCO23p23cU4' },
    { id: 'gym-balls', name: ['Bälle', 'Balls'], at: [[13.9, -9.4]], r: 2, h: 1.5, de: 'XjDDqUCHEN4', en: 'ABBv8nA0XGI' },
    { id: 'gym-ropes', name: ['Kletterseile', 'Climbing ropes'], at: [[4.6, 9.1]], r: 1.6, h: 2.2, de: 'T-9zM9idGSw' },
    { id: 'gym-bars', name: ['Sprossenwand und Muskeln', 'Wall bars and muscles'], at: [[7.6, 10.6]], r: 1.6, h: 2.4, de: 'XjZ5tSXBZG0', en: '2tM1LFFxeKg' },
    { id: 'gym-vault', name: ['Sprungkasten', 'Vaulting box'], at: [[-14.1, -1.6]], r: 2, h: 1.8, de: 'R8OkKIewEA8', en: 'ljRlB6TuMOU' },
    { id: 'gym-beam', name: ['Schwebebalken', 'Balance beam'], at: [[14.3, -1.6]], r: 1.8, h: 1.2, de: 'tgHnY7ejiK8', en: 'dOGAQTwCMdM' },
    { id: 'gym-castle', name: ['Mattenburg', 'Castle of mats'], at: [[13.4, 9]], r: 2.4, h: 2.2, de: 'SKvSguxw7d8', en: '7aaPBp2gw3k' },
    { id: 'gym-stand', name: ['Tribüne und Musik', 'Stand and music'], at: [[-10, 8.5]], r: 2, h: 1.9, de: '2kxJpJXneWs', en: '6WNHyAXIN8c' },
    { id: 'gym-aid', name: ['Erste Hilfe', 'First aid'], at: [[-2.4, 10.7]], r: 1.5, h: 2.1, de: 'szL2_MWtPqA', en: '5tx_8LHgxVw' },
  ],
  aula: [
    { id: 'aula-piano', name: ['Flügel', 'Grand piano'], at: [[-6.7, -6.8]], r: 2, h: 2.2, de: 'ZAc5q83FqQY', en: 'lpWJOb7K1jc' },
    { id: 'aula-microphone', name: ['Mikrofon', 'Microphone'], at: [[1.35, -6.6]], r: 1.4, h: 1.75, de: 'gb0fO9sEXXw', en: 'gjLu1V4p0qs' },
    { id: 'aula-screen', name: ['Leinwand', 'Movie screen'], at: [[3.95, -7.6]], r: 1.6, h: 2.65, de: 'v_dWj-l9ARQ', en: 'PKvU2kfGnCE' },
    { id: 'aula-speaker', name: ['Lautsprecher', 'Loudspeaker'], at: [[8.15, -6.25], [-8.9, -6.15]], r: 1.5, h: 2.15, de: 'SBCTU5NR5DE', en: 'wi_aawsChqA' },
    { id: 'aula-flags', name: ['Flaggen', 'Flags'], at: [[-4.5, -8.9]], r: 1.5, h: 2.5, de: 'XQmJve3yD9Q', en: 'em_eaQArno8' },
    { id: 'aula-castle', name: ['Bühnenbild', 'Stage scenery'], at: [[-4.4, -11]], r: 1.5, h: 2, de: 'chjKmDojk3g', en: '_jaSFtcDEiE' },
    { id: 'aula-showcase', name: ['Schaukasten mit Kunst', 'Display case with art'], at: [[13.1, 5.9], [9.5, -11]], r: 1.8, h: 2.6, de: 'dNBZb2l9OjU', en: 'T-fMSph7Iyo' },
    { id: 'aula-tree', name: ['Baum am Eingang', 'Tree at the entrance'], at: [[-5.6, 14.8]], r: 2, h: 2.2, de: 'S4C046bUF8A', en: 'V4m9SefyRjg' },
    { id: 'aula-library', name: ['Bibliothek', 'Library'], at: [[-15.6, -6]], r: 2.4, h: 2.1, de: '883IXyEpSaA', en: '_YqYtdPUis4' },
    { id: 'aula-birds', name: ['Papiervögel', 'Paper birds'], at: [[0, 2.6]], r: 1.8, h: 3, de: 'EEzVxn0PacQ', en: '7KPaxKUDj6I' },
    { id: 'aula-stairs', name: ['Treppe', 'Stairs'], at: [[12, 3.6]], r: 1.6, h: 1.6, de: 'DxTkUT3kxwA' },
    { id: 'aula-singing', name: ['Singkreis', 'Singing circle'], at: [[-9, 0.4]], r: 2.4, h: 1, de: '2FpV31B3ZKs' },
  ],
};
