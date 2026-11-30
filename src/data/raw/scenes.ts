// 场景库
// #id|中文名|英文名|图标|描述
// w: 关键词（英文，逗号分隔，按知识库匹配）
// p: 关键搭配（与搭配库文本一致）
// s: 英文|中文|其他可接受说法(;;分隔)|难度
// d: A或B|角色|英文|中文
export default `
#airport|机场和航空公司|Airport & Airline|✈️|值机、安检、登机、转机、行李与航班变更
w: airport,flight,passport,boarding pass,gate,luggage,baggage,seat,window,aisle,security,customs,delay,departure,arrival,terminal,destination,check-in,board,declare,weight,passenger
p: check in,check in luggage,go through security,take off,be about to,keep an eye on,want to change,be required to,leave for,get a refund
s: I'd like to check in for my flight to London.|我想办理飞往伦敦的航班值机。|I would like to check in for my flight to London.;;I want to check in for my flight to London.|1
s: Could I have a window seat, please?|请问我可以要一个靠窗的座位吗？|Can I have a window seat, please?;;Could I get a window seat, please?;;Can I get a window seat?|1
s: I'd like to check in one suitcase.|我想托运一个行李箱。|I would like to check in one suitcase.;;I want to check in one suitcase.;;I'd like to check one suitcase.|2
s: How many bags can I take on board?|我可以带几件行李登机？|How many bags can I carry on board?;;How many bags can I bring on board?|2
s: Which gate does the flight leave from?|这个航班从哪个登机口出发？|Which gate does the flight depart from?;;What gate does the flight leave from?|2
s: My flight has been delayed for two hours.|我的航班延误了两个小时。|My flight was delayed for two hours.;;My flight has been delayed by two hours.;;My flight was delayed by two hours.|2
s: I missed my connecting flight.|我错过了转机航班。|I missed my connection.|2
s: Where can I pick up my luggage?|我在哪里取行李？|Where can I collect my luggage?;;Where do I pick up my luggage?;;Where can I get my luggage?|1
s: One of my bags is missing.|我的一个包不见了。|One of my bags is lost.;;One of my suitcases is missing.|2
s: I have nothing to declare.|我没有需要申报的物品。|I don't have anything to declare.|2
s: I'm here on vacation for a week.|我来这里度假一周。|I am here on vacation for a week.;;I'm here on holiday for a week.|1
s: Is there free Wi-Fi at the airport?|机场有免费Wi-Fi吗？|Does the airport have free Wi-Fi?|1
s: I want to change my flight to tomorrow.|我想把航班改到明天。|I'd like to change my flight to tomorrow.;;I would like to change my flight to tomorrow.|2
d: A|值机员|Good morning. Can I see your passport, please?|早上好。请出示您的护照。
d: B|旅客|Sure, here you are. I'd like to check in for my flight to London.|好的，给您。我想办理飞往伦敦的航班值机。
d: A|值机员|Do you have any bags to check in?|您有需要托运的行李吗？
d: B|旅客|Yes, one suitcase. Could I have a window seat, please?|有，一个行李箱。请问我可以要靠窗的座位吗？
d: A|值机员|No problem. Here's your boarding pass. You're boarding at Gate 12.|没问题。这是您的登机牌。您在12号登机口登机。
d: B|旅客|Thank you. What time does boarding start?|谢谢。几点开始登机？
d: A|值机员|At 9:40. Please go through security at least thirty minutes before that.|9点40分。请至少提前三十分钟过安检。

#hotel|酒店入住与退房|Hotel Check-in & Check-out|🏨|入住登记、确认预订、房间问题、延迟退房与结账
w: hotel,reservation,reception,lobby,room,key,breakfast,towel,checkout,deposit,elevator,floor,view,Wi-Fi,guest,noise,shower,quiet,available,included
p: check in,check out,confirm a reservation,have a reservation,book a room,fully booked,leave the luggage,require a deposit,have a problem with,put through,call a taxi,give back
s: I'd like to check in.|我想办理入住。|I would like to check in.;;I want to check in.;;Can I check in, please?|1
s: I have a reservation under the name Wang.|我用王这个名字预订了。|I have a reservation in the name of Wang.;;I've got a reservation under the name Wang.;;I have a booking under the name Wang.|2
s: Could you confirm my reservation?|你能确认一下我的预订吗？|Can you confirm my reservation?;;Could you confirm my booking?;;Can you confirm my booking?|1
s: Is breakfast included?|包含早餐吗？|Does the price include breakfast?;;Is breakfast included in the price?;;Does it include breakfast?|1
s: Could I have a late checkout?|我可以延迟退房吗？|Can I have a late checkout?;;Could I get a late checkout?;;Is a late checkout possible?|2
s: What time is checkout?|几点退房？|When is checkout?;;What time do I need to check out?;;What time should I check out?|1
s: The air conditioner in my room doesn't work.|我房间的空调坏了。|The air conditioner in my room is not working.;;The air conditioner in my room isn't working.;;The AC in my room doesn't work.|2
s: Could I get some extra towels?|能多给我几条毛巾吗？|Can I get some extra towels?;;Could I have some extra towels?;;Can I have some more towels?|1
s: Can I leave my luggage here until three?|我可以把行李放在这里到三点吗？|Could I leave my luggage here until three?;;Can I leave my bags here until three?|2
s: What's the Wi-Fi password?|Wi-Fi密码是多少？|What is the Wi-Fi password?;;Could you tell me the Wi-Fi password?|1
s: My room is too noisy. Could I change rooms?|我的房间太吵了。我可以换房间吗？|My room is too noisy. Can I change rooms?;;My room is too noisy. Could I change my room?|2
s: I'd like to check out, please.|我想退房。|I would like to check out, please.;;I want to check out.;;Can I check out, please?|1
s: Could you call a taxi for me?|你能帮我叫辆出租车吗？|Can you call a taxi for me?;;Could you call me a taxi?;;Can you get me a taxi?|1
d: A|前台|Good evening. Welcome to the Grand Hotel. How can I help you?|晚上好，欢迎来到格兰德酒店。有什么可以帮您？
d: B|客人|Hi, I'd like to check in. I have a reservation under the name Wang.|你好，我想办理入住。我用王这个名字预订了。
d: A|前台|Let me check... Yes, a double room for three nights. May I see your passport?|我查一下……是的，双人间住三晚。可以看一下您的护照吗？
d: B|客人|Here you are. Is breakfast included?|给您。包含早餐吗？
d: A|前台|Yes, breakfast is served from seven to ten on the second floor.|包含，早餐七点到十点在二楼供应。
d: B|客人|Great. Could I have a late checkout on Friday?|太好了。我周五可以延迟退房吗？
d: A|前台|Sure, you can check out at one. Here's your key. Your room is 805.|可以，您可以一点退房。这是您的钥匙，房间是805。

#restaurant|餐厅点餐|Restaurant|🍽️|订座、点菜、饮食限制、投诉与结账
w: restaurant,menu,table,order,waiter,dish,dessert,drink,water,bill,tip,receipt,allergy,spicy,delicious,fresh,vegetable,soup,salad,steak,sauce
p: book a table,be ready,have a look,highly recommend,recommend a restaurant,come with,be allergic to,bring the bill,check the bill,pay by card,leave a tip,keep the change,make a mistake,be out of,feel like
s: A table for two, please.|请给我们一张两人桌。|Table for two, please.;;Could we have a table for two?;;Can we have a table for two, please?|1
s: Could we see the menu, please?|请给我们看一下菜单好吗？|Can we see the menu, please?;;Could we have the menu, please?;;Can we have the menu?|1
s: What do you recommend?|你推荐什么？|What would you recommend?;;What do you suggest?|1
s: I'm allergic to nuts.|我对坚果过敏。|I am allergic to nuts.;;I have a nut allergy.|1
s: Is this dish very spicy?|这道菜很辣吗？|Is this dish spicy?;;Is this very spicy?|1
s: I'll have the chicken with rice.|我要鸡肉配米饭。|I will have the chicken with rice.;;I'd like the chicken with rice.;;Can I have the chicken with rice?|1
s: Could I have a glass of water?|能给我一杯水吗？|Can I have a glass of water?;;Could I get a glass of water?;;Can I get a glass of water?|1
s: Does the steak come with fries?|牛排配薯条吗？|Does the steak come with french fries?;;Is the steak served with fries?|2
s: This isn't what I ordered.|这不是我点的。|This is not what I ordered.|2
s: Could we have the bill, please?|请给我们结账好吗？|Can we have the bill, please?;;Could we get the check, please?;;Can we get the check, please?;;The bill, please.|1
s: Can I pay by card?|我可以刷卡吗？|Can I pay by credit card?;;Could I pay by card?;;Do you take cards?|1
s: Is the tip included?|小费包含在内吗？|Is service included?;;Is the tip included in the bill?|2
s: The food was delicious, thank you.|食物很好吃，谢谢。|The food was delicious, thanks.;;Thank you, the food was delicious.|1
d: A|服务员|Good evening. Are you ready to order?|晚上好。您准备好点餐了吗？
d: B|顾客|Almost. What do you recommend?|快了。你推荐什么？
d: A|服务员|The grilled fish is very popular. It comes with salad and rice.|烤鱼很受欢迎，配沙拉和米饭。
d: B|顾客|Sounds good. I'll have that. By the way, I'm allergic to nuts.|听起来不错，我就要这个。顺便说一下，我对坚果过敏。
d: A|服务员|No problem. There are no nuts in that dish. Anything to drink?|没问题，那道菜里没有坚果。要喝点什么吗？
d: B|顾客|Just a glass of water, please.|一杯水就好，谢谢。
d: A|服务员|Sure. I'll be right back with your water.|好的，我马上给您拿水。

#shopping|购物和付款|Shopping & Payment|🛍️|询价、试穿、尺码颜色、折扣、退换货
w: shop,store,price,size,color,discount,refund,receipt,cash,card,sale,item,brand,clothes,shoe,jacket,bag,cheap,expensive,try,fit,return
p: look around,look for,go shopping,do some shopping,give a discount,pay in cash,pay by card,keep the receipt,get a refund,be out of,think about,use a card
s: I'm just looking around, thanks.|我只是随便看看，谢谢。|I'm just looking, thanks.;;I am just looking around, thank you.;;I'm just browsing, thanks.|1
s: How much is this jacket?|这件夹克多少钱？|How much does this jacket cost?;;What's the price of this jacket?|1
s: Can I try this on?|我可以试穿这件吗？|Could I try this on?;;May I try this on?;;Can I try it on?|1
s: Do you have this in a larger size?|这个有大一号的吗？|Do you have this in a bigger size?;;Do you have a larger size?;;Do you have it in a larger size?|2
s: Do you have it in black?|这个有黑色的吗？|Does it come in black?;;Do you have this in black?|1
s: It doesn't fit me.|我穿着不合身。|It does not fit me.;;It doesn't fit.|1
s: Can you give me a discount?|能给我打个折吗？|Could you give me a discount?;;Can I get a discount?;;Is there a discount?|1
s: I'll take it.|我买了。|I'll take this one.;;I will take it.|1
s: Where can I pay?|我在哪里付款？|Where do I pay?;;Where is the checkout?|1
s: I'd like to return this, please.|我想退掉这个。|I would like to return this.;;I want to return this.;;Can I return this?|1
s: Can I get a refund?|我可以退款吗？|Could I get a refund?;;Can I have a refund?;;Is it possible to get a refund?|1
s: Here's my receipt.|这是我的收据。|Here is my receipt.;;This is my receipt.|1
d: A|店员|Hi there. Are you looking for anything in particular?|您好。您在找什么特别的东西吗？
d: B|顾客|I'm looking for a winter jacket. How much is this one?|我在找一件冬季外套。这件多少钱？
d: A|店员|It's 120 dollars, but it's 20% off this week.|120美元，不过这周打八折。
d: B|顾客|Nice. Can I try it on? Do you have it in a medium?|不错。我可以试穿吗？有中号吗？
d: A|店员|Yes, here you go. The fitting room is over there.|有，给您。试衣间在那边。
d: B|顾客|It fits well. I'll take it. Can I pay by card?|很合身，我买了。可以刷卡吗？
d: A|店员|Of course. Please keep the receipt in case you want to return it.|当然可以。请保留收据，以防您想退货。

#bank|银行和汇款|Bank & Money Transfer|🏦|开户、存取款、转账汇款、换汇、挂失
w: bank,account,money,cash,card,balance,transfer,fee,exchange rate,currency,ATM,deposit,loan,form,password,payment,sign,exchange
p: make a payment,receive a payment,pay the bill,pay back,want to know,go wrong,require a signature,provide information,help with,use a card,put on hold
s: I'd like to open a bank account.|我想开一个银行账户。|I would like to open a bank account.;;I want to open a bank account.;;I'd like to open an account.|1
s: I'd like to transfer money to another account.|我想把钱转到另一个账户。|I would like to transfer money to another account.;;I want to transfer money to another account.|2
s: How long does the transfer take?|转账需要多长时间？|How long will the transfer take?|1
s: Is there a fee for this transfer?|这笔转账有手续费吗？|Is there a fee for the transfer?;;Do you charge a fee for this transfer?|2
s: What's the exchange rate today?|今天的汇率是多少？|What is the exchange rate today?;;What's today's exchange rate?|2
s: I'd like to exchange dollars for euros.|我想把美元换成欧元。|I would like to exchange dollars for euros.;;I want to change dollars into euros.;;I'd like to change dollars into euros.|2
s: I'd like to check my balance.|我想查一下余额。|I would like to check my balance.;;I want to check my balance.;;Can I check my balance?|1
s: The ATM kept my card.|取款机吞了我的卡。|The ATM took my card.;;The ATM swallowed my card.|2
s: I lost my credit card.|我的信用卡丢了。|I've lost my credit card.;;I have lost my credit card.|1
s: Why was my card declined?|我的卡为什么被拒了？|Why did my card get declined?|2
s: Please fill out this form.|请填写这张表格。|Please fill in this form.;;Could you fill out this form?|1
s: Where do I sign?|我在哪里签字？|Where should I sign?|1
d: A|柜员|Good morning. How can I help you today?|早上好。今天有什么可以帮您？
d: B|客户|Hi, I'd like to send money to my sister in Canada.|你好，我想给我在加拿大的妹妹汇款。
d: A|柜员|Sure. Do you have her bank details?|好的。您有她的银行账户信息吗？
d: B|客户|Yes, here they are. Is there a fee for this transfer?|有，在这里。这笔转账有手续费吗？
d: A|柜员|It's 15 dollars, and it usually takes two business days.|手续费15美元，一般需要两个工作日。
d: B|客户|That's fine. What's the exchange rate today?|没问题。今天的汇率是多少？
d: A|柜员|One dollar is 1.36 Canadian dollars. Please fill out this form and sign here.|1美元兑1.36加元。请填写这张表格并在这里签字。

#hospital|医院和药店|Hospital & Pharmacy|🏥|挂号预约、描述症状、看诊、取药与用药说明
w: hospital,doctor,nurse,patient,appointment,pain,fever,headache,cough,symptom,medicine,pill,prescription,pharmacy,allergy,insurance,emergency,throat,stomach,hurt,sick,breathe
p: make an appointment,need to see a doctor,have a fever,feel better,feel sick,get better,take medicine,be allergic to,call an ambulance,call in sick,have a seat,do exercise
s: I'd like to make an appointment with a doctor.|我想预约看医生。|I would like to make an appointment with a doctor.;;I want to make an appointment with a doctor.;;I'd like to see a doctor.|2
s: I don't feel well.|我感觉不舒服。|I do not feel well.;;I'm not feeling well.;;I feel sick.|1
s: I have a headache and a fever.|我头疼还发烧。|I've got a headache and a fever.|1
s: I've had a cough for three days.|我咳嗽三天了。|I have had a cough for three days.|2
s: My throat hurts.|我嗓子疼。|I have a sore throat.;;My throat is sore.|1
s: I'm allergic to penicillin.|我对青霉素过敏。|I am allergic to penicillin.|2
s: How often should I take this medicine?|这个药应该多久吃一次？|How often do I take this medicine?;;How often should I take it?|2
s: Take two pills after each meal.|每餐后吃两片。|Take two pills after every meal.|2
s: Do I need a prescription for this?|这个需要处方吗？|Do I need a prescription?;;Is a prescription needed for this?|2
s: Does my insurance cover this?|我的保险包括这个吗？|Will my insurance cover this?;;Is this covered by my insurance?|2
s: Is there a pharmacy near here?|这附近有药店吗？|Is there a pharmacy nearby?;;Where is the nearest pharmacy?|1
s: I hope you get better soon.|希望你早日康复。|Hope you get better soon.;;I hope you feel better soon.|1
d: A|医生|Hello, please have a seat. What seems to be the problem?|你好，请坐。哪里不舒服？
d: B|病人|I don't feel well. I have a headache and a fever.|我感觉不舒服，头疼还发烧。
d: A|医生|How long have you had these symptoms?|这些症状持续多久了？
d: B|病人|Since yesterday morning. I've also had a bad cough.|从昨天早上开始。我还咳得很厉害。
d: A|医生|Are you allergic to any medicine?|你对什么药物过敏吗？
d: B|病人|Yes, I'm allergic to penicillin.|是的，我对青霉素过敏。
d: A|医生|OK. Take this medicine twice a day and get plenty of rest. You should feel better in a few days.|好的。这个药一天吃两次，多休息。几天后应该就会好转。

#transport|租车和交通|Car Rental & Transport|🚗|问路、公共交通、打车、租车与加油停车
w: car,bus,train,taxi,subway,station,stop,ticket,fare,traffic,driver,license,parking,gas,map,direction,route,platform,highway,rent,insurance,drive,turn
p: take a taxi,take the bus,get off,get on,get to,go straight,get lost,keep going,give directions,know the way,leave behind,allow time for,find it easy,call a taxi
s: How do I get to the train station?|我怎么去火车站？|How can I get to the train station?;;How do I get to the station?;;Which way is the train station?|1
s: Go straight and turn left at the second light.|直走，在第二个红绿灯左转。|Go straight and turn left at the second traffic light.;;Go straight ahead and turn left at the second light.|2
s: Which bus goes to the city center?|哪路公交车去市中心？|Which bus goes downtown?;;What bus goes to the city center?|1
s: Where should I get off?|我应该在哪里下车？|Where do I get off?;;Which stop should I get off at?|1
s: How much is the fare to the airport?|去机场的车费是多少？|What's the fare to the airport?;;How much does it cost to get to the airport?|2
s: Could you take me to this address?|你能送我到这个地址吗？|Can you take me to this address?;;Please take me to this address.|1
s: I'd like to rent a car for three days.|我想租车三天。|I would like to rent a car for three days.;;I want to rent a car for three days.|2
s: Is insurance included in the price?|价格包含保险吗？|Does the price include insurance?;;Is insurance included?|2
s: Do I need to return the car with a full tank?|还车时需要加满油吗？|Should I return the car with a full tank?|3
s: Is there a parking lot near here?|这附近有停车场吗？|Is there a parking lot nearby?;;Where can I park near here?|1
s: We got stuck in traffic.|我们堵在路上了。|We were stuck in traffic.|2
s: I think we're lost.|我觉得我们迷路了。|I think we are lost.;;I think we got lost.|1
d: A|游客|Excuse me, how do I get to the train station?|打扰一下，请问怎么去火车站？
d: B|路人|It's a bit far to walk. You can take the number 5 bus.|走路有点远。你可以坐5路公交车。
d: A|游客|Where should I get off?|我应该在哪里下车？
d: B|路人|Get off at Central Square. The station is right across the street.|在中央广场下车，车站就在街对面。
d: A|游客|How long does it take?|要多长时间？
d: B|路人|About fifteen minutes, but allow time for traffic at this hour.|大约十五分钟，不过这个时间要预留堵车的时间。
d: A|游客|Thanks a lot!|非常感谢！

#work|工作和会议|Work & Meetings|💼|会议安排、汇报沟通、邮件往来、请假与协作
w: work,office,meeting,project,report,deadline,email,schedule,colleague,manager,client,presentation,agenda,feedback,document,team,task,discuss,attend,prepare,send
p: have a meeting,give a presentation,work on,work from home,put off,call off,make a decision,take a break,take responsibility,get in touch,check your email,receive an email,confirm the time,bring up,come up with,call back,leave early,let me know
s: Let's schedule a meeting for Monday.|我们把会议安排在周一吧。|Let's set up a meeting for Monday.;;Let's arrange a meeting for Monday.|2
s: Could we put off the meeting until Friday?|我们能把会议推迟到周五吗？|Can we put off the meeting until Friday?;;Could we postpone the meeting until Friday?;;Can we move the meeting to Friday?|2
s: I'm working on the report now.|我正在写那份报告。|I am working on the report now.;;I'm working on the report right now.|1
s: I'll send you the file by email.|我会通过邮件把文件发给你。|I will send you the file by email.;;I'll email you the file.|1
s: Did you receive my email?|你收到我的邮件了吗？|Have you received my email?;;Did you get my email?|1
s: We need to finish this by Friday.|我们需要在周五前完成这个。|We have to finish this by Friday.|1
s: Can I call you back in ten minutes?|我十分钟后给你回电话可以吗？|Could I call you back in ten minutes?;;Can I call you back in 10 minutes?|1
s: I'd like to bring up one more point.|我想再提一点。|I would like to bring up one more point.;;I'd like to raise one more point.|3
s: Let me know if you have any questions.|如果有任何问题请告诉我。|Please let me know if you have any questions.;;Let me know if you have questions.|1
s: I'm working from home today.|我今天在家办公。|I am working from home today.;;I work from home today.|1
s: I have to leave early today.|我今天得早点走。|I need to leave early today.;;I've got to leave early today.|1
s: Thanks for your feedback.|谢谢你的反馈。|Thank you for your feedback.;;Thanks for the feedback.|1
d: A|经理|Hi Lisa, how's the project going?|丽莎，项目进展怎么样？
d: B|员工|Pretty well. I'm working on the final report now.|挺顺利的。我正在写最终报告。
d: A|经理|Great. Can you finish it by Friday? The client wants to see it next week.|很好。你周五前能完成吗？客户下周要看。
d: B|员工|I think so. Could we have a short meeting on Thursday to discuss it?|我觉得可以。我们周四能开个短会讨论一下吗？
d: A|经理|Sure. Let's meet at two. I'll send you an invite.|当然。我们两点见，我给你发会议邀请。
d: B|员工|Perfect. I'll send you a draft before the meeting.|太好了。会议前我把草稿发给你。
d: A|经理|Thanks. Let me know if you need any help.|谢谢。需要帮忙就告诉我。

#social|日常社交|Everyday Social|☕|问候寒暄、自我介绍、邀约、感谢与道歉
w: friend,people,party,weekend,invitation,hobby,family,conversation,coffee,birthday,fun,nice,glad,sorry,meet,invite,introduce,join,thank,enjoy
p: make friends,get along with,keep in touch,get to know,come from,go out,have a good time,feel like,do me a favor,give someone a call,think so,help yourself,feel free to,look forward to
s: Nice to meet you.|很高兴认识你。|It's nice to meet you.;;Pleased to meet you.;;Nice meeting you.|1
s: Let me introduce myself.|让我自我介绍一下。|Let me introduce myself first.;;May I introduce myself?|1
s: Where are you from?|你是哪里人？|Where do you come from?|1
s: What do you do for a living?|你是做什么工作的？|What do you do?;;What's your job?|2
s: Would you like to join us for dinner?|你想和我们一起吃晚饭吗？|Do you want to join us for dinner?;;Would you like to have dinner with us?|2
s: I'd love to, thanks.|我很乐意，谢谢。|I would love to, thanks.;;I'd love to, thank you.|1
s: Sorry, I'm busy this weekend.|抱歉，我这周末很忙。|Sorry, I am busy this weekend.;;I'm sorry, I'm busy this weekend.|1
s: Thanks for inviting me.|谢谢你邀请我。|Thank you for inviting me.;;Thanks for the invitation.|1
s: Could you do me a favor?|你能帮我个忙吗？|Can you do me a favor?;;Could you help me?|1
s: Let's keep in touch.|我们保持联系吧。|Let's stay in touch.|1
s: I had a great time tonight.|我今晚玩得很开心。|I had a really good time tonight.;;I had a good time tonight.|1
s: Sorry I'm late.|抱歉我迟到了。|Sorry for being late.;;I'm sorry I'm late.;;Sorry, I'm late.|1
d: A|新同事|Hi, I don't think we've met. I'm Tom.|嗨，我们好像没见过。我是汤姆。
d: B|你|Nice to meet you, Tom. I'm Chen. I just joined the marketing team.|很高兴认识你，汤姆。我是陈，刚加入市场部。
d: A|新同事|Welcome! Where are you from?|欢迎！你是哪里人？
d: B|你|I'm from Hangzhou. It's my first time living abroad.|我来自杭州。这是我第一次在国外生活。
d: A|新同事|Some of us are going out for dinner on Friday. Would you like to join us?|我们几个周五要出去吃晚饭，你想一起来吗？
d: B|你|I'd love to, thanks for inviting me.|我很乐意，谢谢你邀请我。
d: A|新同事|Great. I'll give you a call on Friday afternoon.|太好了。周五下午我给你打电话。

#travel|旅游与观光|Travel & Sightseeing|🗺️|景点门票、导览、拍照、推荐与旅行计划
w: tour,tourist,museum,ticket,map,guide,photo,souvenir,beach,view,attraction,history,culture,local,famous,sightseeing,trip,vacation,explore,visit
p: go sightseeing,go on a trip,take a photo,be allowed to,get permission,suggest a place,recommend booking,look forward to,look up,keep in mind,come across,find out,get lost
s: How much is a ticket to the museum?|博物馆门票多少钱？|How much is the museum ticket?;;How much does a ticket to the museum cost?|1
s: What time does the museum close?|博物馆几点关门？|When does the museum close?|1
s: Is there a guided tour in English?|有英文导览吗？|Do you have a guided tour in English?;;Is there an English guided tour?|2
s: Could you take a photo of us?|你能帮我们拍张照吗？|Can you take a photo of us?;;Could you take a picture of us?;;Can you take a picture of us?|1
s: Are we allowed to take photos here?|这里可以拍照吗？|Can we take photos here?;;Is it OK to take photos here?;;Are we allowed to take pictures here?|2
s: What are the main attractions here?|这里的主要景点有哪些？|What are the main sights here?;;What should we see here?|2
s: Can you show me on the map?|你能在地图上指给我看吗？|Could you show me on the map?|1
s: Is it within walking distance?|走路能到吗？|Can I walk there?;;Is it walking distance?|2
s: I'm looking forward to the trip.|我很期待这次旅行。|I am looking forward to the trip.;;I'm really looking forward to the trip.|2
s: Where can I buy some souvenirs?|我在哪里可以买纪念品？|Where can I buy souvenirs?|1
s: We spent the whole day sightseeing.|我们观光了一整天。|We spent all day sightseeing.|2
s: I'd like to try some local food.|我想尝尝当地的食物。|I would like to try some local food.;;I want to try some local food.|1
d: A|游客|Excuse me, is there a guided tour in English today?|打扰一下，今天有英文导览吗？
d: B|工作人员|Yes, there's one at eleven and another at two.|有，十一点一场，两点还有一场。
d: A|游客|Great. How much is a ticket?|太好了。门票多少钱？
d: B|工作人员|It's fifteen dollars, and the tour is free with your ticket.|十五美元，凭票可免费参加导览。
d: A|游客|Are we allowed to take photos inside?|里面可以拍照吗？
d: B|工作人员|Yes, but please don't use the flash.|可以，但请不要用闪光灯。
d: A|游客|Got it. Thanks for your help!|明白了。谢谢你的帮助！
#smalltalk|闲聊开场|Small Talk|💬|打招呼问近况、聊天气和周末、把话题接下去
w: weather,weekend,week,day,morning,news,work,rain,sun,cold,hot,busy,tired,good,great,really,pretty,actually,ask,talk
p: have a good time,go out,feel like,feel tired,think so,get to know,come back,take a break
s: How's it going?|最近怎么样？|How are you doing?;;How are you?;;How are you doing these days?;;How's everything going?;;How are things?|1
s: Not bad. How about you?|还不错，你呢？|Not too bad. How about you?;;Not bad. What about you?;;Pretty good. How about you?|1
s: How was your weekend?|你周末过得怎么样？|How was the weekend?;;Did you have a good weekend?|1
s: It was great. I went hiking with some friends.|很棒，我和几个朋友去爬山了。|It was great, I went hiking with some friends.;;It was great. I went hiking with friends.|2
s: Lovely weather today, isn't it?|今天天气真好，是吧？|Nice weather today, isn't it?;;It's lovely weather today, isn't it?;;Beautiful day today, isn't it?|2
s: It's so cold today.|今天好冷啊。|It's really cold today.;;It is so cold today.;;It's very cold today.|1
s: Have you been busy lately?|你最近忙吗？|Have you been busy recently?;;Are you busy these days?;;Have you been busy these days?|2
s: Yeah, work has been crazy this week.|是啊，这周工作忙疯了。|Yes, work has been crazy this week.;;Yeah, work has been really busy this week.|2
s: Really? What happened?|真的吗？发生什么了？|Oh really? What happened?|1
s: That sounds like fun.|听起来很好玩。|That sounds fun.;;Sounds like fun.;;That sounds like a lot of fun.|1
s: By the way, did you see the news?|对了，你看到那条新闻了吗？|By the way, have you seen the news?;;Oh, by the way, did you see the news?|2
s: Anyway, it was nice talking to you.|总之，跟你聊天很愉快。|Anyway, it was nice talking with you.;;Anyway, nice talking to you.;;Anyway, it was good talking to you.|2
d: A|邻居|Hey! How's it going?|嘿！最近怎么样？
d: B|你|Not bad. How about you?|还不错，你呢？
d: A|邻居|Pretty good, thanks. How was your weekend?|挺好的，谢谢。你周末过得怎么样？
d: B|你|It was great. I went hiking with some friends. What did you do?|很棒，我和几个朋友去爬山了。你做什么了？
d: A|邻居|Nothing special. I just stayed home because of the rain.|没什么特别的，下雨就待在家里了。
d: B|你|That sounds relaxing. Lovely weather today, though, isn't it?|听起来挺放松的。不过今天天气真好，是吧？
d: A|邻居|It really is. Anyway, I have to go. Nice talking to you!|确实。好了，我得走了，跟你聊天很愉快！
d: B|你|You too. See you later!|我也是。回头见！
#hobbies|兴趣爱好|Hobbies & Free Time|🎨|聊爱好、运动、看剧听歌、周末安排
w: hobby,music,movie,game,sport,book,photo,cooking,travel,fun,free,interesting,enjoy,like,love,play,watch,read,listen
p: feel like,go out,go shopping,go sightseeing,do exercise,take a photo,think about,look forward to,work out
s: What do you do in your free time?|你空闲时间做什么？|What do you do in your spare time?;;What do you like to do in your free time?;;What do you usually do in your free time?|2
s: I like reading and cooking.|我喜欢看书和做饭。|I enjoy reading and cooking.;;I like to read and cook.;;I love reading and cooking.|1
s: Do you play any sports?|你做什么运动吗？|Do you do any sports?;;Do you play sports?|1
s: I go swimming twice a week.|我每周游泳两次。|I swim twice a week.;;I go swimming two times a week.|2
s: What kind of music do you like?|你喜欢什么类型的音乐？|What music do you like?;;What kind of music are you into?|1
s: I'm really into old movies.|我特别喜欢老电影。|I'm really into old films.;;I really like old movies.;;I love old movies.|2
s: Have you seen any good shows lately?|你最近看了什么好看的剧吗？|Have you watched any good shows lately?;;Have you seen any good shows recently?|2
s: You should watch it. It's really good.|你应该看看，真的很好看。|You should watch it, it's really good.;;You should see it. It's really good.;;You have to watch it. It's really good.|1
s: How long have you been doing yoga?|你练瑜伽多久了？|How long have you done yoga?;;How long have you been practicing yoga?|3
s: I started about two years ago.|我大概两年前开始的。|I started two years ago.;;I started around two years ago.|2
s: I'm not very good at it, but it's fun.|我不太擅长，但很好玩。|I'm not very good at it, but it is fun.;;I'm not that good at it, but it's fun.;;I'm not good at it, but it's fun.|2
s: Maybe we can go together sometime.|也许我们哪天可以一起去。|Maybe we could go together sometime.;;Maybe we can go together some time.;;We should go together sometime.|2
d: A|朋友|So what do you do in your free time?|那你空闲时间都做什么？
d: B|你|I like reading and cooking. And I go swimming twice a week.|我喜欢看书和做饭，每周还游两次泳。
d: A|朋友|Nice! I'm really into photography. I take photos almost every weekend.|不错！我特别喜欢摄影，几乎每个周末都去拍照。
d: B|你|That sounds interesting. How long have you been doing it?|听起来很有意思。你拍了多久了？
d: A|朋友|I started about two years ago. I'm not very good at it, but it's fun.|大概两年前开始的。我不太擅长，但很好玩。
d: B|你|I'd love to see your photos sometime.|哪天很想看看你拍的照片。
d: A|朋友|Sure! Maybe we can go out and take some photos together this weekend.|当然！也许这个周末我们可以一起出去拍照。
d: B|你|I'd love that. Let me know when you're free.|太好了，你有空就告诉我。
#opinions|表达看法与感受|Opinions & Feelings|💭|说出想法、同意或不同意、表达情绪与安慰
w: idea,opinion,problem,reason,mind,sure,right,wrong,true,happy,sad,worried,glad,sorry,agree,believe,mean,understand,feel,hope
p: think so,think about,have no idea,feel better,feel tired,make a decision,as far as I know,keep in mind,give up
s: What do you think?|你觉得呢？|What do you think about it?;;What's your opinion?|1
s: I think it's a good idea.|我觉得这是个好主意。|I think that's a good idea.;;I think it is a good idea.;;I think this is a good idea.|1
s: I totally agree with you.|我完全同意你的看法。|I completely agree with you.;;I totally agree.;;I agree with you completely.|2
s: I'm not so sure about that.|这个我不太确定。|I'm not sure about that.;;I'm not too sure about that.;;I'm not so sure.|2
s: I see what you mean, but I don't agree.|我明白你的意思，但我不同意。|I see what you mean, but I disagree.;;I know what you mean, but I don't agree.;;I understand what you mean, but I don't agree.|3
s: That makes sense.|有道理。|That makes sense to me.;;That's a good point.;;That makes a lot of sense.;;It makes sense.|1
s: To be honest, I don't really like it.|说实话，我不太喜欢。|To be honest, I don't like it very much.;;Honestly, I don't really like it.|2
s: I'm so happy for you!|真为你高兴！|I'm really happy for you!;;I am so happy for you!;;I'm very happy for you!|1
s: I'm a bit worried about the interview.|我有点担心面试。|I'm a little worried about the interview.;;I am a bit worried about the interview.|2
s: Don't worry. Everything will be fine.|别担心，一切都会好的。|Don't worry, everything will be fine.;;Don't worry. Everything will be OK.;;Don't worry. It'll be fine.|1
s: I'm sorry to hear that.|听到这个消息我很难过。|I'm so sorry to hear that.;;Sorry to hear that.;;I'm really sorry to hear that.|1
s: It's up to you.|由你决定。|It's your decision.;;It's your call.;;That's up to you.|2
d: A|朋友|I'm thinking about changing jobs. What do you think?|我在考虑换工作，你觉得呢？
d: B|你|I think it's a good idea. You've been unhappy at work for a while.|我觉得是个好主意，你在工作上不开心好一阵子了。
d: A|朋友|I know, but I'm a bit worried. The new job pays less.|我知道，但我有点担心，新工作工资低一些。
d: B|你|I see what you mean. But money isn't everything.|我明白你的意思，但钱不是一切。
d: A|朋友|That makes sense. I just don't want to make the wrong decision.|有道理。我只是不想做错决定。
d: B|你|Don't worry. Take your time and think about it. It's up to you.|别担心，慢慢想。由你决定。
d: A|朋友|Thanks. I feel better after talking to you.|谢谢，跟你聊完我感觉好多了。
d: B|你|Anytime. Let me know what you decide.|随时找我。决定了告诉我。
#plans|约时间与电话聊天|Making Plans & Phone Chats|📱|约见面、改时间、打电话发语音的常用说法
w: time,weekend,tonight,tomorrow,plan,phone,message,call,free,busy,late,early,meet,wait,change,hear,mind,sound,minute,later
p: let me know,give someone a call,call back,leave a message,put off,call off,come with,look forward to,keep in touch,go out,be late,feel free to
s: Are you free this weekend?|你这周末有空吗？|Are you free on the weekend?;;Are you available this weekend?;;Do you have time this weekend?|1
s: Do you want to grab a coffee sometime?|改天要不要一起喝杯咖啡？|Do you want to get a coffee sometime?;;Would you like to grab a coffee sometime?;;Want to grab a coffee sometime?|2
s: How about Saturday afternoon?|周六下午怎么样？|What about Saturday afternoon?|1
s: Sounds good. See you then.|听起来不错，到时见。|Sounds good, see you then.;;Sounds great. See you then.;;That sounds good. See you then.|1
s: Something came up. Can we do it another day?|我临时有事，我们能改天吗？|Something came up. Can we do it some other day?;;Something came up, can we do it another day?;;Something came up. Could we do it another day?|3
s: Sorry, I'm running a bit late.|抱歉，我要晚一点到。|Sorry, I'm running a little late.;;Sorry, I'm a bit late.;;Sorry, I'm going to be a bit late.|2
s: I'll be there in ten minutes.|我十分钟后到。|I'll be there in 10 minutes.;;I will be there in ten minutes.;;I'll get there in ten minutes.|1
s: Can you hear me now?|现在能听到我说话吗？|Can you hear me?|1
s: Sorry, you're breaking up.|抱歉，你的声音断断续续的。|Sorry, you're cutting out.;;Sorry, the line is breaking up.|3
s: I'll call you back later.|我晚点给你回电话。|I'll call you back in a bit.;;I will call you back later.;;Let me call you back later.|1
s: Just text me when you get there.|你到了就给我发个消息。|Just send me a message when you get there.;;Text me when you get there.;;Just message me when you get there.|2
s: Let me check my schedule and get back to you.|我看一下日程再回复你。|Let me check my calendar and get back to you.;;I'll check my schedule and get back to you.|3
d: A|朋友|Hey, are you free this weekend? Do you want to grab a coffee?|嘿，你这周末有空吗？要不要一起喝杯咖啡？
d: B|你|Sure! How about Saturday afternoon?|好啊！周六下午怎么样？
d: A|朋友|Sounds good. Let's meet at the café near the station at three.|不错。我们三点在车站旁边的咖啡馆见。
d: B|你|Great. See you then.|好的，到时见。
d: A|朋友|Hi, sorry, I'm running a bit late. I'll be there in ten minutes.|嗨，抱歉，我要晚一点，十分钟后到。
d: B|你|No problem. Take your time. I'll get us a table.|没事，不着急，我先找个位子。
d: A|朋友|Thanks! Can I get you anything on my way?|谢谢！路上要帮你带点什么吗？
d: B|你|No, I'm fine. Just text me when you get there.|不用了。你到了给我发个消息就行。
#formalgreet|正式场合问候寒暄|Formal Greetings & Pleasantries|🤝|正式见面问候、自我介绍、问候旅途与近况、得体地致谢与道别
w: guest,visit,trip,journey,country,city,people,meeting,time,family,card,glad,kind,warm,nice,meet,thank,hope,introduce
p: take a seat,have a seat,come from,look forward to,get to know,keep in touch,have a good time,make sure
s: Good morning. It's a pleasure to meet you.|早上好，很高兴见到您。|Good morning. It is a pleasure to meet you.;;Good morning. Pleased to meet you.;;Good morning. It's a pleasure meeting you.|1
s: Allow me to introduce myself. My name is Li Ming.|请允许我自我介绍，我叫李明。|Allow me to introduce myself, my name is Li Ming.;;Let me introduce myself. My name is Li Ming.;;May I introduce myself? My name is Li Ming.|2
s: Here is my business card.|这是我的名片。|This is my business card.;;Here's my business card.;;Please take my business card.|1
s: I've heard a lot about you.|久仰大名。|I have heard a lot about you.;;I've heard so much about you.|2
s: Thank you for coming all this way.|感谢您远道而来。|Thank you for coming such a long way.;;Thanks for coming all this way.;;Thank you for making the long trip.|2
s: Did you have a pleasant journey?|您一路上还顺利吗？|Did you have a good journey?;;Did you have a pleasant trip?;;I hope you had a pleasant journey.|2
s: Is this your first visit to China?|这是您第一次来中国吗？|Is this your first time in China?;;Is this your first trip to China?;;Have you been to China before?|1
s: I hope you're enjoying your stay.|希望您在这里过得愉快。|I hope you are enjoying your stay.;;I hope you're enjoying your time here.;;I hope you are enjoying your visit.|2
s: How have you been since we last met?|自上次见面后您一切都好吗？|How have you been since we last met|3
s: Please give my regards to your family.|请代我向您的家人问好。|Please give my best regards to your family.;;Please say hello to your family for me.;;Please send my regards to your family.|2
s: Thank you for your kind hospitality.|感谢您的盛情款待。|Thank you for your hospitality.;;Thank you very much for your kind hospitality.;;Thanks for your kind hospitality.|2
s: It was an honor to meet you. I hope we meet again soon.|很荣幸见到您，希望我们很快再见。|It was an honor meeting you. I hope we meet again soon.;;It was an honour to meet you. I hope we meet again soon.;;It was an honor to meet you. I hope to see you again soon.|2
d: A|来访嘉宾|Good morning. It's a pleasure to meet you. I'm David Brown.|早上好，很高兴见到您。我是大卫·布朗。
d: B|你|Good morning, Mr. Brown. Welcome. Allow me to introduce myself. My name is Li Ming. Here is my business card.|早上好，布朗先生，欢迎您。请允许我自我介绍，我叫李明，这是我的名片。
d: A|来访嘉宾|Thank you. I've heard a lot about you.|谢谢，久仰大名。
d: B|你|Thank you for coming all this way. Did you have a pleasant journey?|感谢您远道而来。一路上还顺利吗？
d: A|来访嘉宾|Yes, very smooth, thank you. Everyone has been very kind.|很顺利，谢谢。大家都非常友好。
d: B|你|I'm glad to hear that. Is this your first visit to China?|很高兴听您这么说。这是您第一次来中国吗？
d: A|来访嘉宾|It's my second time, but my first time in this city.|这是第二次，不过是第一次来这座城市。
d: B|你|Then I hope you're enjoying your stay. Please have a seat.|那希望您在这里过得愉快。请坐。
#reception|招待会与茶歇闲谈|Receptions & Coffee Breaks|☕|招待会、会议茶歇上与人搭话、得体地聊天和结束谈话
w: event,coffee,conference,city,food,culture,weather,company,country,interesting,beautiful,famous,wonderful,join,enjoy,recommend,mind,later
p: get to know,come from,look forward to,keep in touch,feel free to,let me know,help yourself,recommend a restaurant
s: Excuse me, may I join you?|打扰一下，我可以加入你们吗？|Excuse me, can I join you?;;Excuse me, mind if I join you?;;Excuse me, could I join you?|1
s: I don't think we've met. I'm Li Ming from ABC Company.|我们好像还没见过，我是ABC公司的李明。|I don't think we have met. I'm Li Ming from ABC Company.;;I don't believe we've met. I'm Li Ming from ABC Company.|2
s: Are you enjoying the conference so far?|到目前为止，会议还满意吗？|Are you enjoying the conference?;;How are you enjoying the conference so far?;;How do you like the conference so far?|2
s: I really enjoyed your speech this morning.|我非常喜欢您今天上午的发言。|I really enjoyed your talk this morning.;;I enjoyed your speech this morning very much.;;Your speech this morning was excellent.|2
s: What brings you to Shanghai?|您来上海是有什么事吗？|What brought you to Shanghai?;;Why are you in Shanghai?|2
s: Have you had a chance to look around the city?|您有机会在城里逛逛吗？|Have you had a chance to see the city?;;Have you had time to look around the city?;;Have you had a chance to explore the city?|3
s: If you have time, I'd recommend visiting the old town.|如果有时间，我推荐您去老城区看看。|If you have time, I would recommend visiting the old town.;;If you have time, I recommend visiting the old town.;;If you have time, you should visit the old town.|2
s: The weather has been lovely this week.|这周天气一直很好。|The weather has been nice this week.;;We've had lovely weather this week.;;The weather has been lovely this week|1
s: How long will you be staying?|您会待多久？|How long are you staying?;;How long will you stay?;;How long are you going to stay?|1
s: It's been a pleasure talking with you.|和您聊天很愉快。|It's been a pleasure talking to you.;;It has been a pleasure talking with you.;;It was a pleasure talking with you.|2
s: Please excuse me. I need to say hello to a colleague.|失陪一下，我得去跟一位同事打个招呼。|Please excuse me, I need to say hello to a colleague.;;Excuse me, I need to go and say hello to a colleague.;;If you'll excuse me, I need to say hello to a colleague.|3
s: Let's keep in touch.|我们保持联系。|Let's stay in touch.;;Let's keep in touch|1
d: A|你|Excuse me, may I join you? I don't think we've met. I'm Li Ming from ABC Company.|打扰一下，我可以加入吗？我们好像还没见过，我是ABC公司的李明。
d: B|与会嘉宾|Of course. Nice to meet you. I'm Sarah Miller.|当然可以，很高兴认识您。我是莎拉·米勒。
d: A|你|Nice to meet you, Ms. Miller. I really enjoyed your speech this morning.|米勒女士，很高兴认识您。我非常喜欢您今天上午的发言。
d: B|与会嘉宾|Thank you, that's very kind of you. Are you enjoying the conference so far?|谢谢，您过奖了。会议到目前为止还满意吗？
d: A|你|Very much. Have you had a chance to look around the city?|非常满意。您有机会在城里逛逛吗？
d: B|与会嘉宾|Not yet, unfortunately. Is there anything you'd recommend?|可惜还没有。您有什么推荐的吗？
d: A|你|If you have time, I'd recommend visiting the old town. It's beautiful in the evening.|如果有时间，我推荐您去老城区看看，晚上特别美。
d: B|与会嘉宾|Thank you, I'll try. It's been a pleasure talking with you.|谢谢，我会去看看的。和您聊天很愉快。
d: A|你|Likewise. Here is my card. Let's keep in touch.|我也是。这是我的名片，我们保持联系。
`
