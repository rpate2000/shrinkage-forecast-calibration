"""Recreate 6M synthetic productive-time observations; no raw corpus stored."""
import collections,json,random,sys
SEED=180632
rng=random.Random(SEED)
train=collections.defaultdict(lambda:[0,0])
test=collections.defaultdict(lambda:[0,0])
count=checksum=0
for day in range(125):
 for site in range(100):
  region=site//25
  for channel in range(3):
   for shift in range(2):
    for cause in range(2):
     # Population rate moves over time, with a rollout specific to evening chat coaching.
     base=7+region*3+channel*4+shift*5+cause*8+(day%7>=5)*4
     if day>=95 and cause==1 and channel==1 and shift==1: base+=13
     for segment in range(40):
      paid=30+rng.randrange(91)
      lost=(paid*max(0,base+rng.randrange(-9,10))+50)//100
      assert 0<=lost<=paid
      key=(region,channel,shift,cause) if day<80 else ((day-80)//15,region,channel,shift,cause)
      group=(train if day<80 else test)[key]
      group[0]+=paid;group[1]+=lost
      count+=1;checksum+=lost
assert count==6_000_000 and len(train)==48 and len(test)==144
assert sum(v[1] for v in train.values())+sum(v[1] for v in test.values())==checksum
pooled=sum(v[1] for v in train.values())/sum(v[0] for v in train.values())
rows=[]
for k,(p,l) in sorted(test.items()):
 a,b=train[k[1:]]
 rows.append([*k,p,l,b/a])
with open('docs/data.js','w') as f: f.write('const facts='+json.dumps({'rows':rows,'pooled':pooled,'checksum':checksum},separators=(',',':'))+';\n')
for name,weighted in [('pooled',False),('segmented',True)]:
 error=sum(abs(row[6]-row[5]*(row[7] if weighted else pooled)) for row in rows)
 print(name,round(error/sum(row[5] for row in rows)*100,4))
print(count,checksum,len(rows),round(100*pooled,4))
