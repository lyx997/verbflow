// 单词语义关系（只收录词库中已有的词）
// 词的写法：word 或 word/词性（同一个词有多个词性时必须标注，如 fast/adj、work/n）
// syn|词,词,...                 近义词（一组互为近义）
// ant|词,词                     反义词（一对）
// fam|词,词,...                 同词族（同一个词根变化出的词）
// conf|词,词,...|区别说明|例句1 / 例句2 / ...   易混词
export default `
syn|big,large
syn|small,little
syn|begin,start
syn|finish,end/v,complete
syn|quick,fast/adj
syn|quickly,fast/adv
syn|difficult,hard
syn|correct,right
syn|sick,ill
syn|happy,glad
syn|shop/n,store
syn|photo,picture
syn|luggage,baggage
syn|holiday,vacation
syn|kid,child
syn|answer/v,reply,respond
syn|shut,close
syn|maybe,perhaps
syn|great,wonderful
syn|fix,repair
syn|choose,pick
syn|hurry,rush
syn|certain,sure
syn|exam,test
syn|road,street
syn|staff,employee
syn|boss,manager
syn|problem,issue
syn|chance,opportunity
syn|reserve,book/v

ant|big,small
ant|long,short
ant|high,low
ant|hot,cold/adj
ant|warm,cool
ant|fast/adj,slow
ant|easy,difficult
ant|right,wrong
ant|cheap,expensive
ant|happy,sad
ant|full,empty
ant|open/adj,closed
ant|clean/adj,dirty
ant|quiet,noisy
ant|safe,dangerous
ant|early,late
ant|near/adj,far
ant|wide,narrow
ant|heavy,light/adj
ant|wet,dry
ant|strong,weak
ant|rich,poor
ant|young,old
ant|new,old
ant|interesting,boring
ant|polite,rude
ant|busy,free
ant|possible,impossible
ant|same,different
ant|public,private
ant|healthy,sick
ant|modern,traditional
ant|local,international
ant|push,pull
ant|buy,sell
ant|win,lose
ant|open/v,close
ant|start,finish
ant|remember,forget
ant|accept,refuse
ant|increase,reduce
ant|love,hate
ant|laugh,cry
ant|succeed,fail
ant|send,receive
ant|teach,learn
ant|always,never
ant|here,there
ant|inside,outside
ant|upstairs,downstairs
ant|before,after
ant|together,alone
ant|entrance,exit
ant|departure,arrival
ant|past,future
ant|morning,evening
ant|question,answer/n
ant|sunny,cloudy

fam|decide,decision
fam|choose,choice
fam|live/v,life
fam|arrive,arrival
fam|deliver,delivery
fam|pay/v,payment
fam|reserve,reservation
fam|invite,invitation
fam|inform,information
fam|interest,interested,interesting
fam|bored,boring
fam|worry/n,worry/v,worried
fam|surprise,surprised
fam|help/n,help/v,helpful
fam|care,careful,carefully
fam|easy,easily
fam|quick,quickly
fam|slow,slowly
fam|safe,safety
fam|health,healthy
fam|success,succeed
fam|photo,photography
fam|tour,tourist
fam|drive,driver
fam|teach,teacher
fam|own,owner
fam|lead,leader
fam|manage,manager
fam|serve,service
fam|complain,complaint
fam|weigh,weight
fam|true,truth
fam|different,difference
fam|know,knowledge
fam|lose,lost
fam|miss,missing
fam|break/v,broken
fam|person,personal
fam|recent,recently
fam|final,finally
fam|special,especially
fam|friend,friendly
fam|use,useful
fam|noise,noisy
fam|sun,sunny
fam|connect,connection
fam|enter,entrance
fam|receive,receipt
fam|save,savings
fam|park/v,parking
fam|check,check-in,checkout

conf|borrow,lend|borrow 是“借入”（向别人借）；lend 是“借出”（借给别人）|Can I borrow your pen? / Can you lend me your pen?
conf|say,tell|say 后面直接接说的内容；tell 后面要接人（tell someone something）|She said she was tired. / She told me she was tired.
conf|speak,talk|speak 侧重“会说某种语言、正式发言”；talk 侧重和人交谈|Do you speak English? / Can we talk later?
conf|see,look,watch/v|see 是自然“看见”；look 是有意去看（look at）；watch 是持续观看动态的东西|I can see the sea. / Look at this photo! / Let's watch a movie.
conf|hear,listen|hear 是“听见”；listen 是有意去听（listen to）|Can you hear me? / Listen to this song.
conf|bring,take|bring 是“带来”（朝说话人这边）；take 是“带走”（离开说话人）|Bring your passport tomorrow. / Take an umbrella with you.
conf|lose,miss|lose 是丢失、输掉；miss 是错过、想念|I lost my wallet. / I missed the bus.
conf|price,cost/n|price 是商品的标价；cost 是花费、成本|What's the price of this bag? / The cost of living is high here.
conf|bill,receipt|bill 是付钱前的账单；receipt 是付钱后的收据|Can I have the bill, please? / Can I have a receipt, please?
conf|trip,journey,travel/n|trip 是一次往返的旅程；journey 是路途本身；travel 泛指旅行（不可数）|We took a trip to Bali. / The journey took six hours. / I love travel.
conf|arrive,reach|arrive 不直接接地点，要说 arrive at / in；reach 直接接地点|We arrived at the hotel at noon. / We reached the hotel at noon.
conf|interested,interesting|-ed 描述人的感受；-ing 描述事物的特点|I'm interested in art. / This museum is interesting.
conf|bored,boring|bored 是人觉得无聊；boring 是事情本身无聊|I'm bored. / The movie was boring.
conf|win,earn|win 是赢得（比赛、奖品）；earn 是靠劳动挣得|We won the game. / She earns a good salary.
conf|rise,raise|rise 是自己上升（不接宾语）；raise 是把某物举起、提高（要接宾语）|Prices rise every year. / Please raise your hand.
conf|fit,suit|fit 是尺寸大小合适；suit 是风格、颜色适合|These shoes fit me well. / Red really suits you.
conf|remember,remind|remember 是自己记得；remind 是提醒别人|I remember his name. / Please remind me to call him.
conf|job,work/n|job 可数，指一份具体的工作；work 不可数，泛指工作、工作量|I found a new job. / I have a lot of work today.
conf|customer,client|customer 是商店、餐厅的顾客；client 是律师、公司等专业服务的客户|Customers can return items within 30 days. / We're meeting a new client today.
conf|during,while|during 后接名词；while 后接句子|I fell asleep during the movie. / I fell asleep while I was watching TV.
conf|since,for|since 后接时间点；for 后接一段时间|I've lived here since 2020. / I've lived here for five years.
conf|already,yet|already 多用于肯定句；yet 多用于否定句和疑问句|I've already eaten. / Have you eaten yet?
conf|too,also|too 一般放句末；also 一般放动词前|I like it too. / I also like it.
conf|in,on,at|at 用于具体时刻；on 用于日期、星期几；in 用于月份、年份、较长时间|at 7 o'clock / on Monday / in July
conf|stay,live|stay 是暂时住；live 是长期居住|I'm staying at a hotel. / I live in Beijing.
conf|book/v,order/v|book 是预订（座位、房间、票）；order 是点餐、订购商品|Let's book a table. / Let's order a pizza.
conf|near/prep,nearby|near 后面要接地点；nearby 单独使用|The hotel is near the station. / Is there a bank nearby?
conf|home,house|house 是房子（建筑物）；home 是家（住的地方）|They bought a new house. / I'm going home.
conf|another,other|another 后接单数名词（再一个）；other 后接复数名词|Can I have another cup? / Do you have other colors?
`
