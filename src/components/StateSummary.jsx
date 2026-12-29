import { createMemo, createSignal } from 'solid-js';
import { useState } from 'stores/state.jsx';
import * as api from 'lib/api.js';
import { bind, getDateString, vec2 } from 'lib/utils';

function TerraQuest(props) {
  if (!props.terraquest) return null;
  const state = useState();
  return (
    <>
      <p>
        {props.terraquest.size.x}x{props.terraquest.size.y}; offset:{' '}
        {props.terraquest.offset.x}x{props.terraquest.offset.y}
      </p>
    </>
  );
}

function StateSummary() {
  const state = useState();
  const pos = () => state.player?.pos || vec2();
  const $pos = (p) => state.setPos(p);
  function addTerraQuest() {
    state.fetchTerraQuest(('' + Math.random()).substring(2, 8));
  }
  function subToTerraQuest(patp) {
    const terraquestId = '/pond/' + patp;
    state.subToTerraQuest(terraquestId);
    state.$('currentTerraQuestId', terraquestId);
  }
  function unsubToTerraQuests() {
    api.unsubscribeToPool();
  }

  return (
    <div class='overflow-y-auto'>
      <ul>
        <For each={Object.entries(state.e?.players || {})}>
          {([patp, player]) => (
            <li>
              {patp}: {player.wake ? getDateString(player.wake) : 'n/a'}
            </li>
          )}
        </For>
      </ul>
      <p>
        Player Pos: {pos().x}x{pos().y}
      </p>
      <p>
        view scale
      </p>
      <div>
        <input
          type='range'
          min='-2'
          max='4'
          step='1'
          use:bind={[() => state.scaleLog, (s) => state.setScaleLog]}
        />
      </div>
      <h3>Current TerraQuest:</h3>
      <p>{state.currentTerraQuestId}</p>
      <Show when={state.e} fallback={<p>No current terraquest</p>}>
        {
          /* <p>
          {state.e.chats.length}
        </p> */
        }
        <TerraQuest id={state.currentTerraQuestId} terraquest={state.e} />
      </Show>
      {
        /* <h3>TerraQuests</h3>
      <ul>
        <For each={Object.entries(state.ponds)}>{([id, pond], i) => (
          <li>
            <TerraQuest id={id} terraquest={pond.terraquest} />
          </li>
        )}</For>
      </ul> */
      }
      <ul>
        <li>
          <button onClick={[subToTerraQuest, our]}>sub to our</button>
        </li>
        <li>
          <button onClick={[subToTerraQuest, '~nec']}>sub to nec</button>
        </li>
        <li>
          <button onClick={[subToTerraQuest, '~bindev-midlev-mindyr']}>
            sub to bindev
          </button>
        </li>
        <li>
          <button onClick={[subToTerraQuest, '~fasdev-naltuc-ravteb']}>
            sub to fasdev
          </button>
        </li>
        <li>
          <button onClick={unsubToTerraQuests}>unsub to terraquests</button>
        </li>
      </ul>
      <input
        class='text-black'
        placeholder='@p'
        name='join'
        onKeyDown={(e) => {
          if (e.code == 'Enter') subToTerraQuest(e.target.value);
        }}
      >
      </input>
      {/* <button onClick={} */}
    </div>
  );
}

export default StateSummary;
