# Board game materials

The lighting, signage, foliage, clothing prints and window art are built by the game modules. See the [tour guide](../../docs/BOARD-TOUR.md) for model sources and the MIT bowl import. The following local WebP maps are derived from [Poly Haven assets released under CC0](https://polyhaven.com/license). Photographs and surface scans are included in the game, with no third-party requests at runtime.

| Surface or sky | Source | Creator |
| --- | --- | --- |
| Packed snow | [Snow 02](https://polyhaven.com/a/snow_02) | Rob Tuytel |
| Market footpaths | [Herringbone Pavement](https://polyhaven.com/a/herringbone_pavement) | Charlotte Baglioni |
| Skate plaza | [Concrete Floor](https://polyhaven.com/a/concrete_floor) | eye-candy.xyz |
| Aggregate and rock | [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02) | Rob Tuytel |
| Clothing | [Denim Fabric](https://polyhaven.com/a/denim_fabric) | Rob Tuytel |
| Shop walls | [Red Brick](https://polyhaven.com/a/red_brick) | Rob Tuytel |
| Pier and chalet timber | [Oak Wood Planks](https://polyhaven.com/a/oak_wood_planks) | Dimitrios Savva |
| Alpine valley | [Lago d'Isola](https://polyhaven.com/a/lago_disola) | Andreas Mischok |
| Daytime sky | [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | Greg Zaal and Jarod Guest |
| Dusk and waterfront | [Venice Sunset](https://polyhaven.com/a/venice_sunset) | Greg Zaal |
| Street surfacing | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel |
| Bank and wall panels | [Concrete Slab Wall 02](https://polyhaven.com/a/concrete_slab_wall_02) | Amal Kumar |
| Roofs and trusses | [Rusty Corrugated Iron](https://polyhaven.com/a/rusty_corrugated_iron) | Charlotte Baglioni |
| Worn paint | [Concrete Floor Painted](https://polyhaven.com/a/concrete_floor_painted) | Rob Tuytel |
| Loading bays | [Painted Metal Shutter](https://polyhaven.com/a/painted_metal_shutter) | Charlotte Baglioni, Rico Cilliers and Dario Barresi |

Each surface is a 512 × 512 conversion of the 1K diffuse map. Each sky uses the tonemapped panorama resized to 4096 × 2048 and cropped to the 1024 rows beginning at row 90. The renderer normalizes the surface colours and builds mipmaps when a sport loads.

The two hawk and river murals in `murals.webp` were generated for Streetline using OpenAI image generation. The shopfronts and graffiti in `breakwater.webp` were generated for the district with OpenAI image generation. The [asset register](../../docs/BOARD-RESEARCH.md) records the conversions, vehicle models, crowd meshes and licensing. The ten park cards in `boards/parks/` use renders from the game engine.
