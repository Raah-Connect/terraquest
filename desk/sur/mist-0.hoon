/-  *terraquest-2
=<
|%
++  name  %mist
+$  rock  ^rock
+$  goal  ^goal
+$  foam  ^foam  :: from lib/terraquest
+$  foam-all  ^foam-all
+$  grit  ^grit
--
|%
:: +$  rock  $~(default-avatar:gen avatar)
+$  rock
  $+  mist-rock
  $:  =stir-ids
      core
  ==
+$  core
  $:  ctid=(unit terraquest-id)  :: current terraquest-id
      ttid=(unit terraquest-id)  :: target terraquest-id
      port-offer=(unit port-offer)
      =avatar
  ==
+$  grits  (list grit)
+$  grit
  $+  mist-grit
  $@  %clear-port-offer
  $%  [%set-ctid terraquest-id=(unit terraquest-id)]
      [%set-avatar =avatar]
      [%set-color color=@ux]
      [%add-thing =thing]
      [%del-thing index=@ud]
      [%set-thing index=@ud =thing]
      [%port-offered port-offer]
      [%accept-port-offer for=terraquest-id]
      [%reject-port-offer for=terraquest-id]
  ==
::
+$  goals  (list goal)
+$  goal
  $+  mist-goal
  $%  grit
      [%add-thing-from-closet =form-id]
      [%update-things-from-closet ~]
      [%port-accepted for=terraquest-id]
      [%port-rejected for=terraquest-id]
      [%kicked for=terraquest-id]
      [%export-self port-offer]
  ==
:: ::
+$  stir
  $:  mpath=mist-path
      id=stir-id
      =goals
  ==
+$  stirred
    $%  [what=%rock =rock]
        [what=%wave id=stir-id =grits]
    ==
::
+$  roar
  $%  [%port-offer-accept port-offer]
      [%port-offer-reject of=terraquest-id from=portal-id]
      [%terraquest-join =terraquest-id]
      [%terraquest-exit =terraquest-id]
  ==
+$  roars  (list roar)
::
--
