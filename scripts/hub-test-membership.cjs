// Only for the disposable local databases in test-flow-preview.cjs.
module.exports = async function grantTestMembership(hub,eco) {
  const owner = (await hub.prepare('SELECT id FROM hub_users').first()).id
  const now = Date.now(), end = now + 30 * 86400000
  const snapshot = JSON.stringify({productId:'daidar-flow',product:'D_hub',period:'monthly',plan:'d_hub',paymentMode:'complimentary',total:0})
  await hub.prepare("INSERT INTO hub_orders(id,order_number,user_id,snapshot,status,created_at,updated_at) VALUES('grant-test','TEST-1',?,?,'approved',1,1)").bind(owner,snapshot).run()
  await hub.prepare("INSERT INTO hub_subscriptions(id,user_id,source_order_id,product_id,snapshot,status,starts_at,expires_at,created_at) VALUES('grant-test',?,'grant-test','daidar-flow',?,'active',1,?,1)").bind(owner,snapshot,end).run()
  await eco.prepare("INSERT INTO ec_entitlements(system,resource_id,user_id,status,starts_at,expires_at,plan,updated_at) VALUES('d_hub','grant-test','test','active',1,?,'D_hub',1)").bind(end).run()
  return { owner, now, end, snapshot }
}
