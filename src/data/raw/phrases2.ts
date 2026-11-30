// 核心动词搭配（扩充）：只写 @动词id 表示继续给已有动词追加搭配
// 搭配行：搭配|中文|例句|例句翻译|场景id(,分隔)
// 例句尽量让搭配原样出现，便于识别、出填空题
export default `
@be
be on time|准时|Please be on time for the meeting.|开会请准时。|work,plans
be busy with|忙于|I'm busy with a report right now.|我现在正忙着写报告。|work
be interested in|对…感兴趣|I'm interested in local history.|我对当地历史感兴趣。|hobbies,travel
be good at|擅长|She is good at languages.|她擅长学语言。|hobbies,work
be afraid of|害怕|My son is afraid of dogs.|我儿子怕狗。|social
be sure about|确定（某事）|Are you sure about the time?|你确定是这个时间吗？|plans
be on the way|在路上|We are on the way. See you soon.|我们在路上了，一会儿见。|plans,transport
be worried about|担心|I am worried about my flight.|我担心我的航班。|opinions,airport
be sold out|卖完；售罄|Sorry, the tickets are sold out.|抱歉，票卖完了。|shopping,travel
be closed|关门；不营业|The museum is closed on Mondays.|博物馆周一闭馆。|travel,shopping

@have
have lunch|吃午饭|Let's have lunch together.|我们一起吃午饭吧。|work,social
have dinner|吃晚饭|We are having dinner at seven.|我们七点吃晚饭。|restaurant,social
have a cold|感冒|I have a cold and a sore throat.|我感冒了，嗓子也疼。|hospital
have a headache|头疼|I have a terrible headache.|我头疼得厉害。|hospital
have a chat|聊一聊|Let's have a quick chat after the meeting.|会后我们简单聊一下吧。|work,smalltalk
have a question|有个问题|I have a question about the bill.|我对账单有个问题。|restaurant,hotel
have time|有时间|Do you have time this afternoon?|你今天下午有空吗？|plans
have a try|试一试|It looks hard, but I'll have a try.|看起来很难，不过我会试试。|hobbies
have a nice day|祝你今天愉快|Thank you. Have a nice day!|谢谢，祝你今天愉快！|shopping,social
have an appointment|有预约|I have an appointment with Dr. Smith at three.|我三点约了史密斯医生。|hospital,work
have a drink|喝一杯|Let's have a drink after work.|下班后去喝一杯吧。|social

@do
do the laundry|洗衣服|I usually do the laundry on Sunday.|我通常周日洗衣服。|social
do homework|做作业|The kids are doing their homework.|孩子们在做作业。|social
do a good job|干得好；做得出色|You did a good job on the presentation.|你的演示做得很好。|work
do the cooking|做饭（负责家里做饭）|My partner does the cooking at home.|我家是我伴侣做饭。|social
do well|表现好；进展好|She did well in the interview.|她面试表现很好。|work
do yoga|练瑜伽|I do yoga twice a week.|我每周练两次瑜伽。|hobbies
do the cleaning|打扫卫生|We do the cleaning together on weekends.|我们周末一起打扫卫生。|social
do without|没有…也行|I can't do without my morning coffee.|我早上离不开咖啡。|social
do nothing|什么都不做|I just want to do nothing this weekend.|这个周末我只想什么都不做。|smalltalk
do some work|做点工作|I need to do some work tonight.|我今晚得做点工作。|work

@make
make a plan|制定计划|Let's make a plan for the weekend.|我们来定一下周末的计划吧。|plans
make a list|列清单|Let's make a list before we go shopping.|去购物前我们先列个清单吧。|shopping
make dinner|做晚饭|I'll make dinner tonight.|今晚我来做晚饭。|social
make coffee|煮咖啡；冲咖啡|Can you make some coffee?|你能煮点咖啡吗？|social
make a change|做出改变；调整|We need to make a change to the schedule.|我们需要调整一下日程。|work,plans
make a suggestion|提个建议|Can I make a suggestion?|我能提个建议吗？|work,opinions
make a noise|发出声音；制造噪音|Please don't make a noise after ten.|十点以后请不要制造噪音。|hotel
make time|抽出时间|I'll make time to see you next week.|下周我会抽时间见你。|plans
make sense|讲得通；有道理|That makes sense. Thanks for explaining.|有道理，谢谢你的解释。|opinions
make an effort|努力；下功夫|I make an effort to speak English every day.|我每天都努力说英语。|hobbies
make a booking|预订（餐位、房间等）|I'd like to make a booking for Friday night.|我想预订周五晚上的位子。|restaurant,hotel

@get
get a job|找到工作|He got a job at a bank.|他在一家银行找到了工作。|work
get married|结婚|They got married last year.|他们去年结婚了。|social
get home|到家|What time did you get home?|你几点到家的？|plans,social
get tired|累了；感到疲劳|I get tired easily these days.|我最近很容易累。|hospital,smalltalk
get a ticket|买到票；拿到票|Where can I get a ticket?|在哪里可以买票？|transport,travel
get stuck|被困住；卡住|We got stuck in traffic for an hour.|我们堵在路上一个小时。|transport
get back to|回复；再联系|I'll get back to you tomorrow.|我明天回复你。|work,plans
get a cold|感冒（得了感冒）|I always get a cold in winter.|我冬天总会感冒。|hospital

@take
take a walk|散步|Let's take a walk after dinner.|晚饭后我们散散步吧。|social
take notes|做笔记|Please take notes during the meeting.|开会时请做笔记。|work
take a look|看一下（常用于请人帮忙看）|Can you take a look at my report?|你能帮我看一下报告吗？|work
take your time|慢慢来；不着急|Take your time. There's no rush.|慢慢来，不着急。|social,plans
take a day off|请一天假|I'm taking a day off tomorrow.|我明天请一天假。|work
take the stairs|走楼梯|The elevator is broken, so let's take the stairs.|电梯坏了，我们走楼梯吧。|hotel
take a nap|小睡一会儿|I usually take a nap after lunch.|我通常午饭后小睡一会儿。|social

@go
go home|回家|It's late. I should go home.|很晚了，我该回家了。|plans
go for a walk|去散步|Do you want to go for a walk?|你想去散步吗？|social,hobbies
go to work|去上班|I go to work by subway.|我坐地铁上班。|work,transport
go back|回去|I want to go back to the hotel.|我想回酒店。|travel,hotel
go on vacation|去度假|We are going on vacation next month.|我们下个月去度假。|travel,plans
go swimming|去游泳|I go swimming every Saturday.|我每周六去游泳。|hobbies
go for a drink|去喝一杯|Let's go for a drink after work.|下班后去喝一杯吧。|social
go well|进展顺利|I hope everything goes well.|希望一切顺利。|opinions,work
go ahead|请便；开始吧|"Can I use this chair?" "Sure, go ahead."|“我能用这把椅子吗？”“当然，请用。”|social
go to the doctor|去看医生|You should go to the doctor.|你应该去看医生。|hospital
go camping|去露营|We go camping every summer.|我们每年夏天都去露营。|hobbies,travel

@come
come on|快点；加油|Come on, we're going to miss the bus!|快点，我们要赶不上公交了！|transport
come over|过来（做客）|Why don't you come over for dinner?|你来我家吃晚饭吧？|social,plans
come home|回家（到家）|What time will you come home?|你几点回家？|social
come early|早点来|Please come early to get a good seat.|请早点来占个好位子。|plans
come and see|来看看|Come and see our new office.|来看看我们的新办公室吧。|work,social
come up|（事情）突然发生|Something came up, so I can't make it tonight.|临时有事，我今晚去不了了。|plans
come along|一起来|You can come along if you want.|你想来的话可以一起来。|plans,social
come first|最重要；排第一|For me, family comes first.|对我来说家庭最重要。|opinions
come by|顺便过来|Come by my office after lunch.|午饭后顺便来我办公室一趟。|work

@give
give someone a ride|开车送某人|Can you give me a ride to the airport?|你能开车送我去机场吗？|transport,airport
give it a try|试一试|I've never done it, but I'll give it a try.|我从没做过，不过我会试试。|hobbies
give a speech|演讲；致辞|She gave a speech at the conference.|她在会议上做了演讲。|reception,work
give an example|举个例子|Can you give an example?|你能举个例子吗？|work,opinions
give feedback|给反馈；提意见|Could you give feedback on my plan?|你能对我的计划提点意见吗？|work
give a reason|给出理由|Please give a reason for the cancellation.|请说明取消的理由。|work
give a gift|送礼物|We usually give gifts at New Year.|我们通常在新年送礼物。|social
give out|分发|They are giving out free samples.|他们在发免费样品。|shopping
give way|让行；让路|You have to give way to buses here.|在这里必须给公交车让行。|transport

@keep
keep calm|保持冷静|Keep calm and wait for the staff.|保持冷静，等待工作人员。|airport
keep quiet|保持安静|Please keep quiet in the library.|图书馆里请保持安静。|travel
keep warm|保暖|Wear a coat to keep warm.|穿上外套保暖。|hospital,smalltalk
keep up with|跟上|It's hard to keep up with the news.|很难跟上新闻的节奏。|work,smalltalk
keep someone waiting|让某人等|Sorry to keep you waiting.|抱歉让你久等了。|work,plans
keep a seat|留个座位|Can you keep a seat for me?|你能帮我留个座位吗？|plans
keep it simple|简单点；别弄复杂|Let's keep it simple and order pizza.|简单点，我们点披萨吧。|plans
keep the door open|让门开着|Please keep the door open.|请让门开着。|hotel
keep track of|记录；掌握…的情况|I use an app to keep track of my spending.|我用一个应用记录开销。|bank
keep fit|保持身材；保持健康|I go swimming to keep fit.|我游泳来保持身材。|hobbies

@put
put on weight|长胖|I put on weight during the holidays.|假期里我长胖了。|hospital
put out|熄灭；扑灭|Please put out your cigarette.|请把烟熄掉。|restaurant
put together|整理；组装|I need to put together a report.|我需要整理一份报告。|work
put it back|放回去|Please put it back on the shelf.|请把它放回架子上。|shopping
put up with|忍受|I can't put up with the noise anymore.|我再也受不了这噪音了。|hotel
put money into|往…存钱；投钱到|I put some money into my savings account.|我往储蓄账户存了些钱。|bank
put safety first|把安全放在首位|We always put safety first.|我们始终把安全放在首位。|work,transport
put up a tent|搭帐篷|We put up our tent near the lake.|我们在湖边搭了帐篷。|travel,hobbies
put on sunscreen|涂防晒霜|Don't forget to put on sunscreen.|别忘了涂防晒霜。|travel
put someone up|留某人住宿|My friend can put us up for a few nights.|我朋友可以让我们住几晚。|travel,social

@look
look at|看着；注视|Look at this photo!|看这张照片！|hobbies
look out|小心；当心|Look out! There's a car coming.|小心！有车来了。|transport
look into|调查；研究一下|I'll look into the problem.|我会调查一下这个问题。|work,hotel
look good|看起来不错；好看|That jacket looks good on you.|那件夹克你穿着很好看。|shopping
look tired|看起来很累|You look tired. Are you OK?|你看起来很累，还好吗？|smalltalk
look the same|看起来一样|These two bags look the same.|这两个包看起来一样。|shopping
look out for|留意；提防|Look out for pickpockets on the subway.|在地铁上留意扒手。|transport,travel
look back|回顾；回想|Looking back, it was a great trip.|回想起来，那是一次很棒的旅行。|travel
look through|浏览；翻看|I looked through the menu.|我翻了翻菜单。|restaurant
look well|气色好|You look well! Did you have a nice holiday?|你气色真好！假期过得好吗？|smalltalk,formalgreet

@leave
leave work|下班|I usually leave work at six.|我通常六点下班。|work
leave home|出门；离家|What time do you leave home in the morning?|你早上几点出门？|plans
leave a review|留下评价|Please leave a review if you enjoyed your stay.|如果您住得满意，请留下评价。|hotel
leave a note|留个便条|I left a note on your desk.|我在你桌上留了张便条。|work
leave someone alone|别打扰某人|Please leave me alone. I'm busy.|请别打扰我，我很忙。|social
leave on time|准时出发|The bus left on time.|公交车准时出发了。|transport
leave out|省略；遗漏|Don't leave out any details.|不要遗漏任何细节。|work

@bring
bring a friend|带个朋友|Can I bring a friend to the party?|我能带个朋友来聚会吗？|social
bring food|带吃的|Everyone brings some food to share.|每个人都带点吃的来分享。|social
bring your passport|带上护照|Don't forget to bring your passport.|别忘了带护照。|airport
bring an umbrella|带伞|You should bring an umbrella. It might rain.|你应该带把伞，可能会下雨。|smalltalk,travel
bring good luck|带来好运|Red is said to bring good luck.|据说红色能带来好运。|social
bring in|吸引（客人）；带来（收入）|The new menu has brought in more customers.|新菜单吸引了更多顾客。|work
bring the kids|带孩子来|Can we bring the kids?|我们能带孩子去吗？|travel,plans
bring together|把…聚在一起|The festival brings people together.|这个节日把人们聚在一起。|social

@find
find a seat|找到座位|We couldn't find a seat on the train.|我们在火车上没找到座位。|transport
find a parking space|找到停车位|It's hard to find a parking space downtown.|在市中心很难找到停车位。|transport
find time|找时间；抽出空|I can't find time to exercise.|我抽不出时间锻炼。|hobbies
find a hotel|找酒店|We need to find a hotel for tonight.|我们得找家今晚住的酒店。|hotel
find it hard|觉得…很难|I find it hard to understand his accent.|我觉得他的口音很难懂。|opinions
find a doctor|找医生|Can you help me find a doctor?|你能帮我找个医生吗？|hospital
find a solution|找到解决办法|We need to find a solution quickly.|我们需要尽快找到解决办法。|work
find an apartment|找到公寓；找房子|It took me a month to find an apartment.|我花了一个月才找到公寓。|social

@need
need a break|需要休息一下|I need a break. Let's stop for ten minutes.|我需要休息一下，停十分钟吧。|work
need a ride|需要搭车|Do you need a ride to the station?|你需要搭车去车站吗？|transport
need some advice|需要一些建议|I need some advice about my visa.|我的签证需要点建议。|airport
need a hand|需要帮一把|Do you need a hand with your bags?|需要帮你拿包吗？|hotel,airport
need to rest|需要静养|You need to rest for a few days.|你需要静养几天。|hospital
need a minute|需要一点时间|I just need a minute to get ready.|我只需要一点时间准备。|plans
need a doctor|需要医生（急需看病）|Call an ambulance! He needs a doctor.|叫救护车！他需要医生。|hospital

@want
want to go|想去|I want to go to the beach tomorrow.|我明天想去海边。|travel
want to try|想尝试；想尝尝|I want to try the local food.|我想尝尝当地的食物。|restaurant,travel
want to buy|想买|I want to buy a gift for my mother.|我想给我妈妈买个礼物。|shopping
want someone to|想要某人做|Do you want me to call a taxi?|要我帮你叫辆出租车吗？|transport
want to learn|想学|I want to learn how to cook.|我想学做饭。|hobbies
want to stay|想住；想待|We want to stay one more night.|我们想多住一晚。|hotel
want to talk|想谈谈|I want to talk to the manager.|我想和经理谈谈。|restaurant,hotel

@use
use the phone|用电话|Can I use your phone?|我能用一下你的电话吗？|social
use a map|用地图|I used a map app to find the hotel.|我用地图应用找到了酒店。|travel
use cash|用现金|Can I use cash here?|这里能用现金吗？|shopping
use up|用完|We've used up all the milk.|我们把牛奶都用完了。|social
use the kitchen|使用厨房|Guests can use the kitchen until ten.|客人十点前可以使用厨房。|hotel
use a coupon|用优惠券|Can I use this coupon?|我可以用这张优惠券吗？|shopping

@know
know about|知道（某事）；了解|Do you know about the new rule?|你知道新规定吗？|work
know how to|知道怎么做；会做|Do you know how to get there?|你知道怎么去那里吗？|travel
know someone well|很了解某人|I've known her for years. I know her well.|我认识她很多年了，很了解她。|social
know for sure|确切知道|I don't know for sure, but I think it's closed.|我不确定，不过我觉得关门了。|opinions
know the area|熟悉这一带|Do you know the area well?|你对这一带熟悉吗？|travel
know better|应该更明白（不该那样做）|I should know better than to drive in rush hour.|我早该知道高峰期别开车。|opinions

@think
think it over|仔细考虑|Let me think it over and call you tomorrow.|让我考虑一下，明天给你打电话。|work,plans
think twice|三思|Think twice before you sign the contract.|签合同之前要三思。|work
think highly of|高度评价；很看重|Everyone thinks highly of her work.|大家都很看重她的工作。|work
think back|回想|When I think back, I miss those days.|回想起来，我很怀念那些日子。|smalltalk
think positive|往好处想|Try to think positive.|试着往好处想。|opinions
think carefully|仔细想想|Think carefully before you answer.|回答前仔细想想。|opinions

@feel
feel good|感觉很好|I feel good after a long walk.|散完步我感觉很好。|hobbies
feel bad|过意不去；内疚|I feel bad about missing your party.|错过你的聚会我很过意不去。|social
feel at home|感觉像在家一样|Please relax and feel at home.|请放松，就当在自己家。|social,formalgreet
feel nervous|感到紧张|I always feel nervous before an interview.|我面试前总是很紧张。|work,opinions
feel dizzy|头晕|I feel dizzy when I stand up.|我站起来就头晕。|hospital
feel cold|觉得冷|I feel cold. Can we close the window?|我觉得冷，能关上窗户吗？|hotel
feel sorry for|同情；为…难过|I feel sorry for him. He lost his job.|我很同情他，他丢了工作。|social

@work
work hard|努力工作|She works hard every day.|她每天都很努力。|work
work late|工作到很晚；加班|I had to work late last night.|我昨晚不得不工作到很晚。|work
work with|和…共事|I work with a great team.|我和一个很棒的团队共事。|work
work part-time|做兼职|I work part-time at a café.|我在一家咖啡馆做兼职。|work
work as|担任；做…工作|She works as a nurse.|她是一名护士。|work,smalltalk
work well|效果好；运转良好|This medicine works well for headaches.|这种药治头疼很有效。|hospital
work in a team|团队合作|I enjoy working in a team.|我喜欢团队合作。|work

@call
call the police|报警|If you see anything strange, call the police.|如果看到可疑情况就报警。|social
call a meeting|召集会议|The manager called a meeting for Monday.|经理召集了周一的会议。|work
call ahead|提前打电话|You should call ahead to book a table.|你应该提前打电话订位。|restaurant
call for help|呼救|She called for help when she fell.|她摔倒时大声呼救。|hospital
call it a day|今天就到这里|It's late. Let's call it a day.|很晚了，今天就到这吧。|work
call room service|叫客房服务|Let's call room service for breakfast.|我们叫客房送早餐吧。|hotel

@help
help someone find|帮某人找|Could you help me find my seat?|你能帮我找一下座位吗？|airport,transport
help each other|互相帮助|Good neighbors help each other.|好邻居互相帮助。|social
help a lot|很有帮助|Thanks, that helps a lot.|谢谢，这很有帮助。|opinions
help someone carry|帮某人拿（东西）|Let me help you carry that.|我来帮你拿吧。|airport,hotel
help the environment|有利于环境|Riding a bike helps the environment.|骑自行车有利于环境。|opinions

@check
check the time|看时间|Let me check the time.|我看一下时间。|plans
check the weather|看天气预报|Check the weather before you go hiking.|去爬山前先看看天气。|travel,hobbies
check your bag|检查包|They will check your bag at the entrance.|入口处会检查你的包。|airport,travel
check availability|查询空房；查有没有空位|Let me check availability for those dates.|我查一下那几天的空房情况。|hotel
check the price|查价格|I'll check the price online first.|我先在网上查一下价格。|shopping
check the schedule|查时刻表；查日程|Let me check the schedule and get back to you.|我查一下日程再回复你。|plans,work

@pay
pay a visit|拜访|We paid a visit to my grandparents.|我们去拜访了我的祖父母。|social
pay extra|额外付费|You have to pay extra for breakfast.|早餐需要额外付费。|hotel
pay online|网上支付|Can I pay online?|我可以在网上付款吗？|shopping
pay the rent|付房租|I pay the rent on the first of the month.|我每月一号付房租。|bank
pay a fine|交罚款|He had to pay a fine for parking there.|他因为在那里停车被罚款了。|transport
pay off|得到回报；还清|All your hard work will pay off.|你的努力终会有回报。|opinions,work

@book
book a ticket|订票|I booked a ticket online.|我在网上订了票。|transport,travel
book a tour|订旅游团|We booked a tour of the old city.|我们订了一个老城游览团。|travel
book in advance|提前预订|It's better to book in advance in summer.|夏天最好提前预订。|travel,hotel
book a taxi|预约出租车|Can you book a taxi for 6 a.m.?|你能帮我约一辆早上6点的出租车吗？|hotel,transport
book an appointment|预约（看病、办事）|I'd like to book an appointment with the dentist.|我想预约看牙医。|hospital

@provide
provide breakfast|提供早餐|The hotel provides free breakfast.|酒店提供免费早餐。|hotel
provide details|提供详细信息|Please provide details of your trip.|请提供你的行程详情。|work
provide transport|提供交通|The company provides transport to the airport.|公司提供去机场的交通。|transport
provide feedback|提供反馈|Customers can provide feedback online.|顾客可以在网上提供反馈。|work

@require
require a passport|需要护照|Entry requires a valid passport.|入境需要有效护照。|airport
require attention|需要处理；需要注意|This problem requires immediate attention.|这个问题需要立即处理。|work
require a visa|需要签证|Do Chinese citizens require a visa?|中国公民需要签证吗？|airport

@allow
allow smoking|允许吸烟|This hotel doesn't allow smoking.|这家酒店不允许吸烟。|hotel
allow someone to|允许某人做|My boss allowed me to leave early.|老板允许我早点走。|work
allow visitors|允许探视；允许参观|The hospital allows visitors until eight.|医院八点前允许探视。|hospital

@suggest
suggest an idea|提出想法|Can I suggest an idea?|我能提个想法吗？|work
suggest a time|提议一个时间|Could you suggest a time for the meeting?|你能提议一个开会时间吗？|work,plans
suggest a restaurant|推荐一家餐厅|Can you suggest a good restaurant nearby?|你能推荐附近一家好餐厅吗？|restaurant
suggest that|建议（做某事）|I suggest that we leave early.|我建议我们早点出发。|plans

@recommend
recommend a hotel|推荐酒店|Can you recommend a hotel near the station?|你能推荐车站附近的酒店吗？|hotel
recommend a dish|推荐一道菜|Could you recommend a dish for me?|你能给我推荐一道菜吗？|restaurant
strongly recommend|强烈推荐|I strongly recommend the seafood.|我强烈推荐海鲜。|restaurant
recommend trying|推荐试试|I recommend trying the local wine.|我推荐你尝尝当地的葡萄酒。|restaurant,travel

@confirm
confirm the address|确认地址|Can you confirm the address, please?|请确认一下地址好吗？|transport,shopping
confirm an order|确认订单|We'll confirm your order by text.|我们会通过短信确认您的订单。|shopping
confirm attendance|确认出席|Please confirm your attendance by Friday.|请在周五前确认是否出席。|work,reception

@receive
receive a call|接到电话|I received a call from the bank.|我接到了银行的电话。|bank
receive a message|收到消息|Did you receive my message?|你收到我的消息了吗？|plans
receive a gift|收到礼物|I received a lovely gift from my colleagues.|我收到了同事送的一份很好的礼物。|social
`
