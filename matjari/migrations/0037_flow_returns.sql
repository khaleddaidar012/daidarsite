-- A web order is not proof of payment. Owner confirms external collection once.
CREATE TABLE flow_web_invoices (
 store_id TEXT NOT NULL, reference TEXT NOT NULL, actor TEXT NOT NULL, lines TEXT NOT NULL,
 net INTEGER NOT NULL CHECK(net>=0), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(store_id,reference), FOREIGN KEY(store_id,reference) REFERENCES orders(store_id,id)
);
CREATE TRIGGER flow_web_invoice_lock BEFORE UPDATE ON flow_web_invoices BEGIN SELECT RAISE(ABORT,'immutable_invoice'); END;
CREATE TRIGGER flow_web_invoice_keep BEFORE DELETE ON flow_web_invoices BEGIN SELECT RAISE(ABORT,'immutable_invoice'); END;

CREATE TABLE flow_returns (
 store_id TEXT NOT NULL, id TEXT NOT NULL, channel TEXT NOT NULL CHECK(channel IN ('web','pos')),
 reference TEXT NOT NULL, actor TEXT NOT NULL, digest TEXT NOT NULL, shift TEXT REFERENCES flow_shifts(id),
 amount INTEGER NOT NULL CHECK(amount>=0), lines TEXT NOT NULL CHECK(json_valid(lines) AND json_array_length(lines)>0),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(store_id,id)
);
CREATE INDEX flow_return_invoice ON flow_returns(store_id,channel,reference);
CREATE INDEX flow_return_shift ON flow_returns(shift);
CREATE TABLE flow_return_items (
 store_id TEXT NOT NULL, return_id TEXT NOT NULL, channel TEXT NOT NULL, reference TEXT NOT NULL,
 line_no INTEGER NOT NULL, qty INTEGER NOT NULL CHECK(qty>0), restock INTEGER NOT NULL CHECK(restock BETWEEN 0 AND qty),
 amount INTEGER NOT NULL CHECK(amount>=0), previous INTEGER NOT NULL, cost INTEGER NOT NULL CHECK(cost>=0),
 PRIMARY KEY(store_id,return_id,line_no), FOREIGN KEY(store_id,return_id) REFERENCES flow_returns(store_id,id)
);
CREATE INDEX flow_return_totals ON flow_return_items(store_id,channel,reference,line_no);
CREATE TRIGGER flow_returns_lock BEFORE UPDATE ON flow_returns BEGIN SELECT RAISE(ABORT,'immutable_return'); END;
CREATE TRIGGER flow_returns_keep BEFORE DELETE ON flow_returns BEGIN SELECT RAISE(ABORT,'immutable_return'); END;
CREATE TRIGGER flow_items_lock BEFORE UPDATE ON flow_return_items BEGIN SELECT RAISE(ABORT,'immutable_return'); END;
CREATE TRIGGER flow_items_keep BEFORE DELETE ON flow_return_items BEGIN SELECT RAISE(ABORT,'immutable_return'); END;

CREATE TRIGGER flow_return_post AFTER INSERT ON flow_returns BEGIN
 SELECT CASE WHEN NEW.shift IS NOT NULL AND NOT EXISTS(
   SELECT 1 FROM flow_shifts WHERE id=NEW.shift AND store_id=NEW.store_id AND actor=NEW.actor AND closed_at IS NULL)
   THEN RAISE(ABORT,'shift_closed') END;
 SELECT CASE WHEN (SELECT sum(amount) FROM flow_returns WHERE store_id=NEW.store_id AND channel=NEW.channel AND reference=NEW.reference)>
   CASE NEW.channel WHEN 'web' THEN (SELECT net FROM flow_web_invoices WHERE store_id=NEW.store_id AND reference=NEW.reference)
   ELSE (SELECT subtotal-discount FROM flow_receipts WHERE store_id=NEW.store_id AND reference=NEW.reference) END
   THEN RAISE(ABORT,'return_conflict') END;
 INSERT INTO inventory_operations(store_id,id,kind,payload_hash,actor_id,actor_name,source,reference,result_json)
 VALUES(NEW.store_id,NEW.id,'return',NEW.digest,NEW.actor,NEW.actor,NEW.channel,NEW.reference,NEW.lines);
 INSERT INTO flow_return_items(store_id,return_id,channel,reference,line_no,qty,restock,amount,previous,cost)
 SELECT NEW.store_id,NEW.id,NEW.channel,NEW.reference,value->>'$.line',value->>'$.qty',value->>'$.restock',
   value->>'$.amount',value->>'$.previous',value->>'$.cost' FROM json_each(NEW.lines);
END;
CREATE TRIGGER flow_return_line AFTER INSERT ON flow_return_items BEGIN
 SELECT CASE WHEN NEW.previous<>(SELECT coalesce(sum(qty),0) FROM flow_return_items WHERE store_id=NEW.store_id
   AND channel=NEW.channel AND reference=NEW.reference AND line_no=NEW.line_no AND return_id<>NEW.return_id)
   THEN RAISE(ABORT,'return_conflict') END;
 INSERT INTO inventory_movements(store_id,id,operation_id,line_no,item_id,kind,before_milli,delta_milli,after_milli,
   value_before_minor,value_delta_minor,value_after_minor,reason)
 SELECT i.store_id,lower(hex(randomblob(16))),NEW.return_id,NEW.line_no,i.id,'return',i.on_hand_milli,NEW.restock,
   i.on_hand_milli+NEW.restock,i.stock_value_minor,NEW.cost,i.stock_value_minor+NEW.cost,'sale return'
 FROM flow_stock_events e JOIN inventory_items i ON i.store_id=e.store_id AND i.id=e.item_id
 WHERE NEW.restock>0 AND e.store_id=NEW.store_id AND e.reference=NEW.reference AND e.line_no=NEW.line_no
   AND e.action=CASE NEW.channel WHEN 'pos' THEN 'sale' ELSE 'fulfill' END;
 SELECT CASE WHEN NEW.restock>0 AND changes()<>1 THEN RAISE(ABORT,'return_conflict') END;
 UPDATE inventory_items SET on_hand_milli=on_hand_milli+NEW.restock,stock_value_minor=stock_value_minor+NEW.cost,
   revision=revision+1,last_movement_at=CURRENT_TIMESTAMP
 WHERE store_id=NEW.store_id AND id=(SELECT item_id FROM inventory_movements WHERE store_id=NEW.store_id
   AND operation_id=NEW.return_id AND line_no=NEW.line_no);
END;
CREATE TRIGGER flow_invoice_final BEFORE UPDATE OF status ON orders
WHEN OLD.status<>NEW.status AND EXISTS(SELECT 1 FROM flow_web_invoices WHERE store_id=OLD.store_id AND reference=OLD.id)
BEGIN SELECT RAISE(ABORT,'flow_stock_final'); END;
