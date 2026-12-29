/-  *terraquest
/+  sprites
|%
++  gen
  |%
  ++  default-terraquest
    |=  [our=ship size=vec2 offset=svec2 av=(unit avatar)]
    ^-  terraquest
    =|  =terraquest
    =.  terraquest  terraquest(size.plot size, offset.plot offset)
    =/  mid-pos  (get-entry-pos terraquest)
    =.  terraquest
      %=  terraquest
        skye.plot         default-skye
        :: spaces.plot         (fill-space size offset /grass)
        players.ephemera  (~(put by players.ephemera.terraquest) our (new-player mid-pos av))
        gate.deed         `0
      ==
    =.  terraquest  (add-shade terraquest [mid-pos /gate 0])
    =.  terraquest  (fill-empty-space terraquest /grass)
    terraquest
  ++  default-skye
    ^-  skye
    %-  malt
    ^-  (list [form-id form])
    =,  sprites
    :~  :-  /floor/wood
        (new-tile 'Wood Floor' floor)
      ::
        :-  /floor/stone
        (new-tile 'Stone Floor' floor-stone)
      ::
        :-  /grass
        (new-tile 'Grass' grass)
      ::
        :-  /cobble
        (new-tile 'Cobble' cobble)
      ::
        :-  /cobble/red
        (new-tile 'Red Cobble' cobble-red)
      ::
        :: :-  /cobble/animated
        :: =/  cobble  (new-tile 'Red Cobble' cobble-red)
        :: ?~  variations.cobble  cobble
        :: =.  i.variations.cobble
        ::   :*  ~  %flat  %loop
        ::       ~['sprites/cobble.png' 'sprites/cobble-red.png']
        ::   ==
        :: cobble
      ::
        :-  /table/round
        =/  table  (new-form-offset %item 'Round Table' table [--0 --4])
        table(collidable %.y)
      ::
        :-  /stool
        (new-form-offset %item 'Stool' stool [--0 --4])
      ::
        :-  /barrel
        =/  barrel  (new-form-offset %item 'Barrel' barrel [--0 --6])
        %=  barrel
          collidable  %.y
        ==
      ::
        :-  /crate
        =/  crate  (new-form-offset %item 'Crate' crate [--0 --2])
        crate(collidable %.y)
      ::
        :-  /sign
        =/  sign  (new-form-offset %item 'Sign' sign [--0 --6])
        %=  sign
          collidable  %.y
        ==
      ::
        :-  /tree
        =/  tree  (new-form-offset %item 'Tree' tree [--16 --42])
        tree(collidable %.y)
      ::
        :-  /wall/stone
        =/  wall-stone  (new-form-variations %wall 'Stone Wall' wall-stone [--0 --32])
        %=  wall-stone
          collidable  %.y
        ==
      ::
        :-  /fence/stone
        =/  wall-stone-small  (new-form-variations %wall 'Small Stone Wall' wall-stone-small [--0 --8])
        wall-stone-small(collidable %.y)
      ::
        :-  /fence/wood
        =/  fence-wood  (new-form-variations %wall 'Wood Fence' fence-wood [--0 --8])
        fence-wood(collidable %.y)
      ::
        :-  /path/road/paved
       (new-form-variations [%wall %flat] 'Paved Road' paved-road *svec2)
      ::
        :-  /path/grassy
        (new-form-variations [%wall %flat] 'Grassy Path' grassy-path *svec2)
      ::
        :-  /portal
        (new-form %item 'Portal' portal)
      ::
        :-  /gate
        (new-form-variations %item 'Gate' gate [--16 --32])
      ::
        :-  /portal/house
        =/  house  (new-form-offset %item 'House Portal' house [--12 --32])
        house(collidable %.y)
      ::
        :-  /tunnel
        (new-form %item 'Tunnel' tunnel)
      ::
        :-  /tunnel/big
        (new-form %item 'Big Tunnel' tunnel-big)
      ::
        :-  /flowers/red
        (new-form %item 'Red Flowers' flowers-red)
      ::
        :-  /shrub
        (new-form-offset %item 'Shrub' shrub [--0 --6])
    ==
  ++  default-closet
    ^-  skye
    %-  malt
    ^-  (list [form-id form])
    =,  sprites
    :~  (new-garb-pair /eyes/tall 'Tall Eyes' 2 1)
        (new-garb-pair /eyes/almond 'Almond Eyes' 2 1)
        (new-garb-pair /eyes/small 'Small Eyes' 2 1)
        (new-garb-pair /eyes/cute 'Cute Eyes' 2 1)
        (new-garb-pair /eyes/big/blue 'Big Blue Eyes' 2 1)
        (new-garb-pair /eyes/big/brown 'Big Brown Eyes' 2 1)
        (new-garb-pair /eyes/big/green 'Big Green Eyes' 2 1)
        (new-garb-pair /brows 'Plain Eyebrows' 2 1)
        (new-garb-pair /brows/uni 'Unibrow' 2 1)
        (new-garb-pair /brows/bushy 'Bushy Eyebrows' 2 1)
        (new-garb-pair /brows/arch 'Arched Eyebrows' 2 1)
        (new-garb-pair /brows/vulcan 'Vulcan Eyebrows' 2 1)
        (new-garb-pair /mouth 'Basic Mouth' 2 1)
        (new-garb-pair /mouth/small 'Small Mouth' 2 1)
        (new-garb-pair /mouth/small/red 'Small Red Mouth' 2 1)
        (new-garb-pair /mouth/small/open 'Small Open Mouth' 2 1)
        (new-garb-pair /mouth/smirk 'Smirk' 2 1)
        (new-garb-pair /mouth/smile 'Smile' 2 1)
        (new-garb-pair /mouth/smile/big 'Big Smile' 2 1)
        (new-garb-pair /hair/brown 'Brown Hair' 3 1)
        (new-garb-pair /tshirt/white 'White T-Shirt' 3 3)
        (new-garb-pair /skirt/red 'Red Skirt' 3 3)
        (new-garb-pair /pants/blue 'Blue Pants' 3 3)
    ==
  ++  default-player
    =|  =player
    player(avatar default-avatar)
  ++  default-avatar
    ^-  avatar
    :-  ~
    :-  :-  color=0xd8.a57c
        (new-garb-thing-offset /body 'Basic Body' 3 3 [--0 --13])
    :~  (new-garb-thing /brows 'Plain Eyebrows' 2 1)
        (new-garb-thing /eyes/tall 'Tall Eyes' 2 1)
        (new-garb-thing /tshirt/white 'White T-Shirt' 3 3)
        (new-garb-thing /pants/blue 'Blue Pants' 3 3)
    ==
  ++  new-garb-pair
    |=  [=form-id name=@t var-count=@ud frame-count=@ud]
    :-  form-id
    (new-garb name (path-to-cord form-id) var-count frame-count *svec2)
  ++  new-garb-thing
    |=  [=form-id name=@t var-count=@ud frame-count=@ud]
    (new-garb-thing-offset form-id name var-count frame-count *svec2)
  ++  new-garb-thing-offset
    |=  [=form-id name=@t var-count=@ud frame-count=@ud offset=svec2]
    ^-  thing
    :-   [form-id 0 *husk-bits]
    (new-garb name (path-to-cord form-id) var-count frame-count offset)
  ++  new-garb
    |=  [name=@t file=@t var-count=@ud frame-count=@ud offset=svec2]
    ^-  form
    :*  name
        type=%garb
        variations=(garb.sprites file var-count frame-count offset)
        *form-bits
    ==
  ++  new-tile
    |=  [name=@t =png]
    (new-form %tile name png)
  ++  new-thing
    |=  [=form-id =form-type name=@t =png]
    ^-  thing
    :-   [form-id 0 *husk-bits]
    (new-form form-type name png)
  ++  new-form
    |=  [=form-type name=@t =png]
    (new-form-offset form-type name png *svec2)
  ++  new-form-offset
    |=  [=form-type name=@t =png offset=svec2]
    ^-  form
    :*  name
        type=form-type
        variations=~[`back+[offset ~ png]]
        *form-bits
    ==
  ++  new-form-variations
    |=  [t=$@(form-type [form-type deep]) name=@t pngs=(list png) offset=svec2]
    ^-  form
    =/  [=form-type =deep]
      ?^  t  t
      [t %back]
    :*  name
        type=form-type
        variations=(turn pngs |=(=png `[deep offset ~ png]))
        *form-bits
    ==
  ++  new-player
    |=  [pos=svec2 av=(unit avatar)]
    ^-  player
    :*  ~
        pos
        %down
        ?~(av default-avatar u.av)
    ==
  --
::
:: ++  fill-space
::   |=  [size=vec2 offset=svec2 id=form-id]
::   ^-  spaces
::   %-  malt
::   =|  spaces=(list [svec2 space])
::   =+  total=(mul size)
::   =|  count=@ud
::   |-  ^-  _spaces
::   ?:  =(total count)
::     spaces
::   =/  pos=svec2
::     :-  (sun:si (mod count x.size))
::     (sun:si (div count x.size))
::   =.  pos  (sum-svec2 pos offset)
::   =/  =space
::     :_  ~
::     :-  ~
::     ^-  husk
::     [id 0 *husk-bits]
::   %=  $
::     count  +(count)
::     spaces  [[pos space] spaces]
::   ==
++  fill-empty-space
  |=  [=terraquest id=form-id]
  ^-  ^terraquest
  ?~  form=(~(gut by skye.plot.terraquest) id ~)  terraquest
  ?.  =(%tile type.form)  terraquest
  =*  spaces  spaces.plot.terraquest
  =*  cave  cave.plot.terraquest
  =*  shade-id  stuff-counter.plot.terraquest
  =+  total=(mul size.plot.terraquest)
  =|  count=@ud
  |-  ^-  ^terraquest
  ?:  =(total count)
    terraquest
  =/  pos=svec2
    :-  (sun:si (mod count x.size.plot.terraquest))
    (sun:si (div count x.size.plot.terraquest))
  =.  pos  (sum-svec2 pos offset.plot.terraquest)
  =/  space  (get-space spaces.plot.terraquest pos)
  ?^  tile.space
    $(count +(count))
  =.  spaces  (~(put by spaces) pos space(tile `shade-id))
  =.  cave
    %+  ~(put by cave)  shade-id
    [pos id 0 *husk-bits]
  =.  shade-id  +(shade-id)
  $(count +(count), terraquest terraquest)
++  spaces-to-grid  :: not used anymore
  |=  [=spaces os=off-size]
  ^-  grid
  =+  (os-to-tl-br os)  :: add tl and br to subject
  :: =|  cols=grid
  |-  ^-  grid
  ?:  =(x.tl x.br)  ~
  :-  |-  ^-  col
      ?:  =(y.tl y.br)  ~
      :-  (~(gut by spaces) tl [~ ~])
      $(y.tl (sum:si y.tl --1))
  $(x.tl (sum:si x.tl --1))
++  comp-to-thing
  |=  =comp
  ^-  thing
  [+<+.comp +>.comp]
::
++  round-dir-8
  |=  [round=?(%ud %lr) =dir-8]
  ^-  dir
  ?:  ?=(dir dir-8)  dir-8
  ?:  ?=(%ud round)
    ?-  dir-8
      ?(%ur %ul)  %up
      ?(%dr %dl)  %down
    ==
  ?-  dir-8
    ?(%dr %ur)  %right
    ?(%dl %ul)  %left
  ==
++  rotate-dir-8
  |=  [a=dir-8 b=dir-8]
  ^-  dir-8
  %-  int-to-dir-8
  (add (dir-8-to-int a) (dir-8-to-int b))
++  rotate-dir
  |=  [a=dir b=dir]
  ^-  dir
  ::  should never need to round bc we're adding even numbers
  (round-dir-8 %ud (rotate-dir-8 a b))
++  dir-8-to-int
  |=  dir=dir-8
  ^-  @ud
  %+  fall
    (find ~[dir] dir-list-8)
  0
  :: ?-  dir
  ::   %down  0
  ::   %dr  1
  ::   %right  2
  ::   %ur  3
  ::   %up  4
  ::   %ul  5
  ::   %left  6
  ::   %dl  7
  :: ==
++  dir-list-8  `(list dir-8)`~[%down %dr %right %ur %up %ul %left %dl]
++  int-to-dir-8
  |=  i=@ud
  ^-  dir-8
  (snag (mod i 8) dir-list-8)
::
++  clamp-pos
  |=  [pos=svec2 os=off-size]
  ^-  svec2
  =+  (os-to-tl-br os)  :: add tl and br to subject
  (max-svec2 tl (min-svec2 pos (sum-svec2 br [-1 -1])))
::
++  os-to-tl-br
  |=  os=off-size
  ^-  tl-br
  =/  ssize  (sign-vec2 size.os)
  =/  bot-right  (sum-svec2 offset.os ssize)
  [offset.os bot-right]
++  sign-vec2
  |=  =vec2
  ^-  svec2
  [(sun:si x.vec2) (sun:si y.vec2)]
++  div-vec2
  |=  [v=vec2 s=$@(@ud vec2)]
  ^-  vec2
  =/  d=vec2  ?@(s [s s] s)
  :-  ?~  x.d  x.v  (div x.v x.d)
  ?~  y.d  y.v  (div y.v y.d)
++  merge-svec2
  |=  fun=$-([@sd @sd] @sd)
  |=  [a=svec2 b=svec2]
  ^-  svec2
  [(fun x.a x.b) (fun y.a y.b)]
++  sum-svec2  (merge-svec2 sum:si)
++  dif-svec2  (merge-svec2 dif:si)
++  pro-svec2  (merge-svec2 pro:si)
++  min-svec2  (merge-svec2 min-si)
++  max-svec2  (merge-svec2 max-si)
++  abs-svec2
  |=  a=svec2
  ^-  vec2
  [(abs:si x.a) (abs:si y.a)]
++  min-si
  |=  [a=@s b=@s]
  ?:  (lth-si a b)
    a
  b
++  max-si
  |=  [a=@s b=@s]
  ?:  (lth-si a b)
    b
  a
++  lth-si
  |=  [a=@s b=@s]
  =(-1 (cmp:si a b))
::
++  path-to-cord
  |=  =path
  (crip (zing (join "-" (turn path trip))))
++  welk  (cury cat 3)
++  numbt
  |=  a=@u
  ^-  @t
  (crip (a-co:co a))
++  murp
  |*  [a=(map) b=$-((pair) (unit (pair)))]
  %-  malt
  %+  murn  ~(tap by a)
  b
++  is-host
  |=  =ship
  ?=(?(%czar %king) (clan:title ship))
::
++  get-space
  |=  [=spaces pos=svec2]
  ^-  space
  (~(gut by spaces) pos *space)
++  get-form
  |=  [=terraquest =form-id]
  ^-  (unit form)
  (~(get by skye.plot.terraquest) form-id)
++  get-form-type
  |=  [=terraquest =form-id]
  ^-  (unit form-type)
  =/  form  (get-form terraquest form-id)
  ?~  form  ~
  `type.u.form
++  get-comp-by-shade-id
  |=  [=terraquest =shade-id]
  ^-  (unit comp)
  =/  shade  (~(get by cave.plot.terraquest) shade-id)
  ?~  shade  ~
  (get-comp-by-shade terraquest shade-id u.shade)
++  get-comp-by-shade
  |=  [=terraquest =shade-id =shade]
  ^-  (unit comp)
  =/  form  (get-form terraquest form-id.shade)
  ?~  form  ~
  `[shade-id shade u.form]
++  jab-by-spaces
  |=  [=terraquest pos=svec2 fun=$-(space space)]
  ^-  ^terraquest
  =.  spaces.plot.terraquest
    %+  ~(put by spaces.plot.terraquest)
      pos
    (fun (get-space spaces.plot.terraquest pos))
  terraquest
++  add-shade-id-to-space
  |=  [=terraquest pos=svec2 =shade-id]
  %^  jab-by-spaces  terraquest  pos
  |=  =space
  space(shades [shade-id shades.space])
++  set-tile-at-space
  |=  [=terraquest pos=svec2 tile=(unit shade-id)]
  %^  jab-by-spaces  terraquest  pos
  |=  =space
  space(tile tile)
++  jab-by-players
  |=  [=terraquest =ship fun=$-(player player)]
  ^-  ^terraquest
  =*  players  players.ephemera.terraquest
  =.  players
    ?.  (~(has by players) ship)  players
    (~(jab by players) ship fun)
  terraquest
++  jab-by-portals
  |=  [=terraquest =portal-id fun=$-(portal portal)]
  ^-  ^terraquest
  =*  portals  portals.deed.terraquest
  =.  portals
    ?.  (~(has by portals) portal-id)  portals
    (~(jab by portals) portal-id fun)
  terraquest
++  jab-by-shades
  |=  [=terraquest id=shade-id fun=$-([=shade =form] shade)]
  ^-  ^terraquest
  =/  shade  (~(gut by cave.plot.terraquest) id ~)
  ?~  shade  terraquest
  =/  form  (get-form terraquest form-id.shade)
  ?~  form  terraquest
  =.  cave.plot.terraquest
    %+  ~(put by cave.plot.terraquest)  id
    (fun shade u.form)
  terraquest
::
++  perm-ok
  |=  [actual=perm needed=perm]
  ^-  ?
  (gte actual needed)
++  get-perm
  |=  [=terraquest host=ship =ship]
  ^-  perm
  ?:  =(host ship)  %admin
  ?~  perm=(~(get by except.perms.deed.terraquest) ship)
    default.perms.deed.terraquest
  u.perm
++  has-perm
  |=  [=terraquest host=ship =ship =perm]
  ^-  ?
  (perm-ok (get-perm terraquest host ship) perm)
++  portal-is-lunk
  |=  [=terraquest =portal-id]
  ^-  ?
  =(`portal-id lunk.deed.terraquest)
++  portal-is-dink
  |=  [=terraquest =portal-id]
  ^-  ?
  (~(has in dinks.deed.terraquest) portal-id)
++  get-gate-pos
  |=  =terraquest
  ^-  (unit svec2)
  =*  gate  gate.deed.terraquest
  ?~  gate  ~
  =/  shade  (~(gut by cave.plot.terraquest) u.gate ~)
  ?~  shade  ~
  `pos.shade
++  get-portal-outlet-pos
  |=  [=terraquest =portal-id]
  ^-  (unit svec2)
  =/  portal  (~(gut by portals.deed.terraquest) portal-id ~)
  ?~  portal  ~
  ?~  outlet.portal
    `(get-entry-pos terraquest)
  =/  shade  (~(gut by cave.plot.terraquest) u.outlet.portal ~)
  ?~  shade  `(get-entry-pos terraquest)
  `pos.shade
++  get-entry-pos
  |=  =terraquest
  ^-  svec2
  %+  fall  (get-gate-pos terraquest)
  %+  sum-svec2  offset.plot.terraquest
  (sign-vec2 (div-vec2 size.plot.terraquest 2))
++  is-husk-collidable
  |=  [=terraquest =husk]
  ^-  ?
  ?^  collidable.husk
    u.collidable.husk
  =/  form  (get-form terraquest form-id.husk)
  ?~  form  %.n
  collidable.u.form
++  is-thing-collidable
  |=  [=terraquest =thing]
  ^-  ?
  ?^  collidable.thing
    u.collidable.thing
  collidable.form.thing
::
++  get-shade-ids
  |=  [=terraquest pos=svec2]
  ^-  (list shade-id)
  =/  space  (get-space spaces.plot.terraquest pos)
  ?~  tile.space
    shades.space
  [u.tile.space shades.space]
++  get-shades
  |=  [=terraquest pos=svec2]
  ^-  (list [shade-id shade])
  =/  shade-ids  (get-shade-ids terraquest pos)
  %+  murn  shade-ids
  |=  id=shade-id
  =/  shade  (~(get by cave.plot.terraquest) id)
  ?~  shade  ~
  `[id u.shade]
++  get-comps
  |=  [=terraquest pos=svec2]
  ^-  (list comp)
  =/  shades  (get-shades terraquest pos)
  %+  murn  shades
  |=  [=shade-id =shade]
  =/  form  (get-form terraquest form-id.shade)
  ?~  form  ~
  `[shade-id shade u.form]
::
++  get-collidable
  |=  [=terraquest pos=svec2]
  ^-  ?
  =/  shade-ids  (get-shade-ids terraquest pos)
  |-  ^-  ?
  ?~  shade-ids  %.n
  =/  shade  (~(get by cave.plot.terraquest) i.shade-ids)
  ?:  &(?=(^ shade) (is-husk-collidable terraquest +.u.shade))
    %.y
  $(shade-ids t.shade-ids)
++  get-collidable-for-shade
  |=  [=terraquest pos=svec2]
  ?:  (get-collidable terraquest pos)  %.y
  %+  lien  ~(val by players.ephemera.terraquest)
  |=  =player  ^-  ?
  =(pos pos.player)
++  get-fx
  |=  =comp
  ?~  fx.comp
    fx.form.comp
  u.fx.comp
++  add-form
  |=  [=terraquest spec=form-spec]
  ^-  ^terraquest
  =*  skye  skye.plot.terraquest
  =.  skye
    (~(put by skye) form-id.spec form.spec)
  terraquest
++  del-form
  |=  [=terraquest =form-id]
  ^-  ^terraquest
  =/  form  (~(gut by skye.plot.terraquest) form-id ~)
  =.  skye.plot.terraquest
    (~(del by skye.plot.terraquest) form-id)
  =/  shades  [keep=*(list [shade-id shade]) del=*(list [shade-id svec2])]
  =.  shades
    %+  roll  ~(tap by cave.plot.terraquest)
    |=  [[=shade-id =shade] =_shades]
    ?:  =(form-id form-id.shade)
      [keep.shades [[shade-id pos.shade] del.shades]]
    [[[shade-id shade] keep.shades] del.shades]
  =.  cave.plot.terraquest  (malt keep.shades)
  =.  terraquest
    %+  roll  del.shades
    |=  [[=shade-id pos=svec2] =_terraquest]
    (del-shade-from-space terraquest shade-id pos)
  terraquest
::
:: resets husk-bits for tile - [offset collidable effects]
:: does not verify form
:: ++  del-tile
::   |=  [=terraquest pos=svec2]
::   ^-  ^terraquest
::   %^  jab-by-spaces  terraquest  pos
::   |=  =space  ^-  _space
::   space(tile ~)
::
++  add-shade
  |=  [=terraquest spec=shade-spec]
  ^-  ^terraquest
  =,  spec
  =/  form-type  (get-form-type terraquest form-id)
  ?~  form-type  terraquest
  ?.  ?=(space-form-type u.form-type)  terraquest
  =*  stuff-counter  stuff-counter.plot.terraquest
  =/  new-husk=husk
    [form-id variation *husk-bits]
  =.  cave.plot.terraquest
    %+  ~(put by cave.plot.terraquest)
      stuff-counter
    [pos new-husk]
  =.  terraquest
    ?:  =(%tile u.form-type)
      (set-tile-at-space terraquest pos `stuff-counter)
    (add-shade-id-to-space terraquest pos stuff-counter)
  =.  stuff-counter  +(stuff-counter)
  terraquest
::
++  del-shade
  |=  [=terraquest id=shade-id]
  ^-  ^terraquest
  =/  shade  (~(gut by cave.plot.terraquest) id ~)
  ?~  shade  terraquest
  =.  cave.plot.terraquest  (~(del by cave.plot.terraquest) id)
  (del-shade-from-space terraquest id pos.shade)
::
++  del-shade-from-space
  |=  [=terraquest id=shade-id pos=svec2]
  ^-  ^terraquest
  %^  jab-by-spaces  terraquest  pos
  |=  =space
  =?  space  =(tile.space `id)
    space(tile ~)
  space(shades (skip shades.space |=(sid=@ =(sid id))))
::
++  move-shade
  |=  [=terraquest id=shade-id pos=svec2]
  ^-  ^terraquest
  =/  shade  (~(gut by cave.plot.terraquest) id ~)
  ?~  shade  terraquest
  =/  form-type  (get-form-type terraquest form-id.shade)
  ?~  form-type  terraquest
  ?.  ?=(space-form-type u.form-type)  terraquest
  =/  old-pos  pos.shade
  =.  cave.plot.terraquest
    %+  ~(put by cave.plot.terraquest)  id
    shade(pos pos)
  =.  terraquest  (del-shade-from-space terraquest id old-pos)
  ?:  =(%tile u.form-type)
    (set-tile-at-space terraquest pos `id)
  (add-shade-id-to-space terraquest pos id)
::
++  cycle-shade
  |=  [=terraquest id=shade-id amt=@ud]
  ^-  ^terraquest
  %^  jab-by-shades  terraquest  id
  |=  [=shade =form]  ^-  _shade
  shade(variation (mod (add amt variation.shade) (lent variations.form)))
++  set-shade-var
  |=  [=terraquest id=shade-id variation=@ud]
  ^-  ^terraquest
  %^  jab-by-shades  terraquest  id
  |=  [=shade =form]  ^-  _shade
  shade(variation (mod variation (lent variations.form)))
++  set-shade-fx
  |=  [=terraquest id=shade-id fax=(unit fx)]
  ^-  ^terraquest
  %^  jab-by-shades  terraquest  id
  |=  [=shade =form]  ^-  ^shade
  shade(fx fax)
++  set-shade-effect
  |=  [=terraquest id=shade-id root=root-condition eff=(unit effect)]
  ^-  ^terraquest
  %^  jab-by-shades  terraquest  id
  |=  [=shade =form]  ^-  ^shade
  =/  fax=fx  (fall fx.shade ~)
  =/  index
    =|  i=@ud
    |-  ^-  (unit @ud)
    ?~  fax  ~
    ?:  =(root.i.fax root)
      `i
    $(i +(i), fax t.fax)
  =.  fax
    ?~  index
      ?~  eff  fax
      (snoc fax [root u.eff])
    ?~  eff  (oust [u.index 1] fax)
    (snap fax u.index [root u.eff])
  shade(fx `fax)
++  set-shade-collidable
  |=  [=terraquest id=shade-id collidable=(unit ?)]
  ^-  ^terraquest
  %^  jab-by-shades  terraquest  id
  |=  [=shade =form]  ^-  _shade
  shade(collidable collidable)
++  set-shade-form-id
  |=  [=terraquest id=shade-id =form-id]
  ^-  ^terraquest
  %^  jab-by-shades  terraquest  id
  |=  [=shade =form]  ^-  _shade
  [pos.shade form-id 0 *husk-bits]
++  add-portal
  |=  [=terraquest for=terraquest-id at=(unit portal-id)]
  ^-  ^terraquest
  =/  portals  portals.deed.terraquest
  %=  terraquest
    portals.deed
      %+  ~(put by portals)  stuff-counter.plot.terraquest
      [~ for at pending=%.y]
    stuff-counter.plot  +(stuff-counter.plot.terraquest)
  ==
++  del-portal
  |=  [=terraquest from=portal-id]
  ^-  ^terraquest
  %=  terraquest
    portals.deed  (~(del by portals.deed.terraquest) from)
  ==
--
